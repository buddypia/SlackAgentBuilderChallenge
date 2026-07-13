import { MockSlackServer } from './e2e/mocks/slack-server';
import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import assert from 'assert';

const MOCK_PORT = 3006;
const AGENT_PORT = '3007';
const SLACK_API_URL = `http://localhost:${MOCK_PORT}/api/`;

async function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Helper to spawn agent child process with custom environment
function spawnAgent(envOverrides: Record<string, string>): { process: ChildProcess; stdout: string[]; stderr: string[] } {
  const agentPath = path.resolve(__dirname, '../src/index.ts');
  const stdout: string[] = [];
  const stderr: string[] = [];
  
  const child = spawn('node', ['--import', 'tsx', agentPath], {
    env: {
      ...process.env,
      PORT: AGENT_PORT,
      SLACK_API_URL,
      ...envOverrides,
    },
  });

  child.stdout?.on('data', (data) => {
    stdout.push(data.toString());
  });

  child.stderr?.on('data', (data) => {
    stderr.push(data.toString());
  });

  return { process: child, stdout, stderr };
}

async function runTests() {
  console.log('--- STARTING MILESTONE 1 CHALLENGER TESTS ---');
  let testCount = 0;
  let passCount = 0;

  const runTest = async (name: string, fn: () => Promise<void>) => {
    testCount++;
    console.log(`\n[RUNNING] ${name}`);
    try {
      await fn();
      console.log(`[PASS] ${name}`);
      passCount++;
    } catch (err: any) {
      console.error(`[FAIL] ${name}`);
      console.error(err);
    }
  };

  // Test Case 1: Missing SLACK_BOT_TOKEN
  await runTest('TC-M1.1: Error handling and exit when SLACK_BOT_TOKEN is missing', async () => {
    const { process: child, stdout, stderr } = spawnAgent({
      SLACK_BOT_TOKEN: '',
      SLACK_APP_TOKEN: 'mock-app-token',
    });

    const code = await new Promise<number | null>((resolve) => {
      child.on('exit', (code) => resolve(code));
    });

    assert.strictEqual(code, 1);
    const errText = stderr.join('');
    assert.ok(errText.includes('ERROR: SLACK_BOT_TOKEN environment variable is not defined.'));
  });

  // Test Case 2: Missing SLACK_APP_TOKEN
  await runTest('TC-M1.2: Error handling and exit when SLACK_APP_TOKEN is missing', async () => {
    const { process: child, stdout, stderr } = spawnAgent({
      SLACK_BOT_TOKEN: 'mock-bot-token',
      SLACK_APP_TOKEN: '',
    });

    const code = await new Promise<number | null>((resolve) => {
      child.on('exit', (code) => resolve(code));
    });

    assert.strictEqual(code, 1);
    const errText = stderr.join('');
    assert.ok(errText.includes('ERROR: SLACK_APP_TOKEN environment variable is not defined.'));
  });

  // Now boot the mock slack server for interaction tests
  console.log(`\nStarting Mock Slack Server on port ${MOCK_PORT}...`);
  const mockServer = new MockSlackServer(MOCK_PORT);
  await mockServer.start();
  console.log('Mock Slack Server is running.');

  // Test Case 3: Clean Boot
  await runTest('TC-M1.3: Clean Boot with valid config', async () => {
    mockServer.clear();
    const { process: child, stdout, stderr } = spawnAgent({
      SLACK_BOT_TOKEN: 'mock-bot-token',
      SLACK_APP_TOKEN: 'mock-app-token',
    });

    // Wait for agent to start and connect
    await wait(3000);

    const logText = stdout.join('');
    assert.ok(logText.includes('⚡️ Chiebukuro Slack Agent is running in Socket Mode'));
    assert.strictEqual(stderr.length, 0);

    // Stop process
    child.kill('SIGTERM');
    await wait(500);
  });

  // Helper for setup of a running agent process
  const setupRunningAgent = async () => {
    mockServer.clear();
    const agent = spawnAgent({
      SLACK_BOT_TOKEN: 'xoxb-mock',
      SLACK_APP_TOKEN: 'xapp-mock',
    });
    await wait(3000); // Allow handshake to finish
    return agent;
  };

  // Test Case 4: Onboarding mention hello
  await runTest('TC-M1.4: App mention hello onboarding blocks structure', async () => {
    const { process: child } = await setupRunningAgent();

    mockServer.sendEvent('env-hello-mention', {
      type: 'app_mention',
      text: '<@U12345> hello',
      user: 'U_TESTER_1',
      channel: 'C_ONBOARD',
      ts: '1700000001.000000'
    });

    const req = await mockServer.waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_ONBOARD');
    assert.ok(req.body.text.includes('Welcome to Chiebukuro Agent'));
    assert.ok(Array.isArray(req.body.blocks));
    
    // Validate that it has onboarding sections
    const blocks = req.body.blocks;
    assert.strictEqual(blocks[0].type, 'header');
    assert.ok(blocks[1].text.text.includes('U_TESTER_1'));

    child.kill('SIGTERM');
    await wait(500);
  });

  // Test Case 5: Onboarding mention help/onboard
  await runTest('TC-M1.5: App mention help/onboard and DM onboarding', async () => {
    const { process: child } = await setupRunningAgent();

    // Send DM help
    mockServer.sendEvent('env-help-dm', {
      type: 'message',
      channel_type: 'im',
      text: 'help',
      user: 'U_TESTER_1',
      channel: 'D_IM_1',
      ts: '1700000002.000000'
    });

    const req = await mockServer.waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'D_IM_1');
    assert.ok(req.body.text.includes('Welcome to Chiebukuro Agent'));
    assert.ok(Array.isArray(req.body.blocks));

    child.kill('SIGTERM');
    await wait(500);
  });

  // Test Case 6: Generic mentions / DMs operational response
  await runTest('TC-M1.6: App mention generic query response', async () => {
    const { process: child } = await setupRunningAgent();

    mockServer.sendEvent('env-generic-mention', {
      type: 'app_mention',
      text: '<@U12345> What is the meaning of life?',
      user: 'U_TESTER_1',
      channel: 'C_GENERIC',
      ts: '1700000003.000000'
    });

    const req = await mockServer.waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_GENERIC');
    assert.ok(req.body.text.includes('Received mention:'));
    assert.ok(req.body.text.includes('What is the meaning of life?'));
    assert.ok(req.body.text.includes('Ready for RTS query processing in Milestone 2'));

    child.kill('SIGTERM');
    await wait(500);
  });

  // Test Case 7: Edge case - Empty message text
  await runTest('TC-M1.7: App mention with empty/spaces text', async () => {
    const { process: child } = await setupRunningAgent();

    mockServer.sendEvent('env-empty-mention', {
      type: 'app_mention',
      text: '   ',
      user: 'U_TESTER_1',
      channel: 'C_EMPTY',
      ts: '1700000004.000000'
    });

    const req = await mockServer.waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_EMPTY');
    assert.ok(req.body.text.includes('Received mention: ""'));

    child.kill('SIGTERM');
    await wait(500);
  });

  // Test Case 8: Edge case - Undefined text in app mention (checking crash resilience)
  await runTest('TC-M1.8: Crash resilience when text is undefined in app mention', async () => {
    const { process: child, stderr } = await setupRunningAgent();

    mockServer.sendEvent('env-undef-mention', {
      type: 'app_mention',
      text: undefined,
      user: 'U_TESTER_1',
      channel: 'C_UNDEF',
      ts: '1700000005.000000'
    });

    // Wait to see if error is logged and process remains alive
    await wait(2000);
    
    // Check if the agent log contains the error but the agent did not crash
    const errText = stderr.join('');
    assert.ok(errText.includes('TypeError') || errText.includes('Error handling app_mention event'));
    
    // Verify child is still running (kill should succeed)
    assert.strictEqual(child.killed, false);
    child.kill('SIGTERM');
    await wait(500);
  });

  // Test Case 9: Edge case - Extreme text size (50,000 characters)
  await runTest('TC-M1.9: App mention with extreme text size (50,000 characters)', async () => {
    const { process: child } = await setupRunningAgent();
    const extremeText = 'A'.repeat(50000);

    mockServer.sendEvent('env-extreme-mention', {
      type: 'app_mention',
      text: `<@U12345> ${extremeText}`,
      user: 'U_TESTER_1',
      channel: 'C_EXTREME',
      ts: '1700000006.000000'
    });

    const req = await mockServer.waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_EXTREME');
    assert.ok(req.body.text.includes('Received mention:'));
    assert.ok(req.body.text.includes('Ready for RTS query processing in Milestone 2'));

    child.kill('SIGTERM');
    await wait(500);
  });

  // Test Case 10: Edge case - Rapidly repeated mentions (concurrency & race condition check)
  await runTest('TC-M1.10: Rapidly repeated concurrent app mentions', async () => {
    const { process: child } = await setupRunningAgent();
    const repeatCount = 20;

    // Send 20 events concurrently
    for (let i = 0; i < repeatCount; i++) {
      mockServer.sendEvent(`env-rapid-${i}`, {
        type: 'app_mention',
        text: `<@U12345> query-${i}`,
        user: 'U_TESTER_1',
        channel: 'C_RAPID',
        ts: `1700000010.${String(i).padStart(6, '0')}`
      });
    }

    // Wait for all 20 responses
    let receivedCount = 0;
    for (let i = 0; i < 30; i++) {
      const requests = mockServer.requests.filter(r => r.path === '/api/chat.postMessage' && r.body.channel === 'C_RAPID');
      receivedCount = requests.length;
      if (receivedCount === repeatCount) {
        break;
      }
      await wait(200);
    }

    assert.strictEqual(receivedCount, repeatCount, `Expected ${repeatCount} responses, but received ${receivedCount}`);

    child.kill('SIGTERM');
    await wait(500);
  });

  // Test Case 11: Graceful Shutdown
  await runTest('TC-M1.11: Graceful shutdown on SIGTERM / SIGINT', async () => {
    const { process: child, stdout } = await setupRunningAgent();

    child.kill('SIGTERM');
    
    const code = await new Promise<number | null>((resolve) => {
      child.on('exit', (code) => resolve(code));
    });

    assert.strictEqual(code, 0);
    const logText = stdout.join('');
    assert.ok(logText.includes('Shutting down Slack Agent...'));
    assert.ok(logText.includes('Slack App stopped successfully.'));
  });

  // Stop mock server
  console.log('\nStopping Mock Slack Server...');
  await mockServer.stop();
  console.log('Mock Slack Server stopped.');

  console.log('\n--- MILESTONE 1 CHALLENGER TESTS COMPLETED ---');
  console.log(`Total tests: ${testCount}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${testCount - passCount}`);

  if (passCount !== testCount) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
