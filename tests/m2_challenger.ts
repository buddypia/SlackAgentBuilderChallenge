import { MockSlackServer } from './e2e/mocks/slack-server';
import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import assert from 'assert';

const MOCK_PORT = 3202;
const AGENT_PORT = '3205';
const SLACK_API_URL = `http://localhost:${MOCK_PORT}/api/`;

async function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function spawnAgent(envOverrides: Record<string, string>): { process: ChildProcess; stdout: string[]; stderr: string[] } {
  const agentPath = path.resolve(__dirname, '../src/index.ts');
  const mcpPath = path.resolve(__dirname, 'e2e/mocks/mcp-server.ts');
  const wikiCliPath = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');
  const stdout: string[] = [];
  const stderr: string[] = [];
  
  const child = spawn('node', ['--import', 'tsx', agentPath], {
    env: {
      ...process.env,
      PORT: AGENT_PORT,
      SLACK_API_URL,
      CHIEBUKURO_MCP_PATH: mcpPath,
      WIKI_CLI_PATH: wikiCliPath,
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

// Subclass MockSlackServer or customize its HTTP behavior for custom tests
class ChallengerSlackServer extends MockSlackServer {
  public customMessages: any[] | null = null;

  constructor(port: number) {
    super(port);
    // Override HTTP handler
    const originalHandler = (this as any).handleHttp.bind(this);
    (this as any).handleHttp = (req: any, res: any) => {
      if (req.url === '/api/assistant.search.context' && this.customMessages) {
        let body = '';
        req.on('data', (chunk: any) => { body += chunk; });
        req.on('end', () => {
          let parsedBody: any = {};
          if (body) {
            if (req.headers['content-type']?.includes('application/json')) {
              try {
                parsedBody = JSON.parse(body);
              } catch (e) {}
            } else {
              const params = new URLSearchParams(body);
              for (const [key, value] of params.entries()) {
                parsedBody[key] = value;
              }
            }
          }

          const slackReq = {
            path: req.url || '',
            body: parsedBody,
            headers: req.headers
          };
          this.requests.push(slackReq);
          (this as any).triggerCallbacks(slackReq);

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            ok: true,
            context: {
              messages: this.customMessages,
              files: []
            }
          }));
        });
        return;
      }
      originalHandler(req, res);
    };
  }
}

async function runTests() {
  console.log('--- STARTING MILESTONE 2 CHALLENGER TESTS ---');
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

  console.log(`\nStarting Challenger Slack Server on port ${MOCK_PORT}...`);
  const mockServer = new ChallengerSlackServer(MOCK_PORT);
  await mockServer.start();
  console.log('Challenger Slack Server is running.');

  console.log('Starting Slack Agent...');
  const { process: agentProcess, stdout, stderr } = spawnAgent({
    SLACK_BOT_TOKEN: 'xoxb-mock',
    SLACK_APP_TOKEN: 'xapp-mock',
  });
  await wait(3000); // Allow handshake to finish
  console.log('Slack Agent is ready.');

  const resetServerState = () => {
    mockServer.clear();
    mockServer.customMessages = null;
  };

  // Test 1: Action token extraction from text split & trim
  await runTest('TC-M2.1: Action token extraction from message text', async () => {
    resetServerState();

    mockServer.sendEvent('env-token-extract', {
      type: 'app_mention',
      text: '<@U12345> Query context action_token=custom-token-xyz extra-stuff',
      user: 'U_TESTER_1',
      channel: 'C_TEST_1',
      ts: '1700000001.000000'
    });

    const rtsReq = await mockServer.waitForRequest((r) => r.path === '/api/assistant.search.context');
    assert.strictEqual(rtsReq.body.action_token, 'custom-token-xyz');
  });

  // Test 2: Guest access block in app mention
  await runTest('TC-M2.2: Guest access block in app_mention', async () => {
    resetServerState();

    mockServer.sendEvent('env-guest-mention', {
      type: 'app_mention',
      text: '<@U12345> Query action_token=token-123',
      user: 'U_GUEST_BOB',
      channel: 'C_TEST_2',
      ts: '1700000002.000000'
    });

    const msg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_TEST_2'
    );
    assert.ok(msg.body.text.includes('Error: Guest user requesting search'));
  });

  // Test 3: Guest access block in DMs
  await runTest('TC-M2.3: Guest access block in DM messages', async () => {
    resetServerState();

    mockServer.sendEvent('env-guest-dm', {
      type: 'message',
      channel_type: 'im',
      text: 'Query action_token=token-123',
      user: 'U_GUEST_BOB',
      channel: 'D_IM_3',
      ts: '1700000003.000000'
    });

    const msg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'D_IM_3'
    );
    assert.ok(msg.body.text.includes('Error: Guest user requesting search'));
  });

  // Test 4: Expired or missing token handling
  await runTest('TC-M2.4: Missing or expired action_token handling', async () => {
    resetServerState();

    mockServer.sendEvent('env-missing-token', {
      type: 'app_mention',
      text: '<@U12345> Query', // no action_token
      user: 'U_TESTER_1',
      channel: 'C_TEST_4',
      ts: '1700000004.000000'
    });

    const msg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_TEST_4'
    );
    assert.ok(msg.body.text.includes('Error: Expired or missing action_token'));
  });

  // Test 5: Workspace DM restrictions (U_UNAUTH prefix)
  await runTest('TC-M2.5: DM restrictions for U_UNAUTH users', async () => {
    resetServerState();

    mockServer.sendEvent('env-unauth-dm', {
      type: 'message',
      channel_type: 'im',
      text: 'Query action_token=token-123',
      user: 'U_UNAUTH_USER',
      channel: 'D_IM_5',
      ts: '1700000005.000000'
    });

    const msg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'D_IM_5'
    );
    assert.ok(msg.body.text.includes('Error: Direct Message from unauthorized user'));
  });

  // Test 6: Channel scope handling (C_CONNECT vs other channels)
  await runTest('TC-M2.6: Channel scope C_CONNECT restricts search context', async () => {
    resetServerState();

    // Normal channel
    mockServer.sendEvent('env-normal-chan', {
      type: 'app_mention',
      text: '<@U12345> Query action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_NORMAL_6',
      ts: '1700000006.000000'
    });

    const rtsReq1 = await mockServer.waitForRequest(
      (r) => r.path === '/api/assistant.search.context' && r.body.channel_scope === 'all'
    );
    assert.ok(rtsReq1);

    // Reset requests for the second event
    mockServer.clear();

    // Connect channel
    mockServer.sendEvent('env-connect-chan', {
      type: 'app_mention',
      text: '<@U12345> Query action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_CONNECT_XYZ',
      ts: '1700000007.000000'
    });

    const rtsReq2 = await mockServer.waitForRequest(
      (r) => r.path === '/api/assistant.search.context' && r.body.channel_scope === 'C_CONNECT_XYZ'
    );
    assert.ok(rtsReq2);
  });

  // Test 7: Rate limit resilience
  await runTest('TC-M2.7: Retry and resilience on RTS rate limiting (429)', async () => {
    resetServerState();

    mockServer.sendEvent('env-rate-limit', {
      type: 'app_mention',
      text: '<@U12345> Query action_token=rate-limit-token',
      user: 'U_TESTER_1',
      channel: 'C_TEST_7',
      ts: '1700000008.000000'
    });

    const statusMsg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_TEST_7' && r.body.text.includes('Rate limit hit')
    );
    assert.ok(statusMsg);

    // The agent retries, which converts action_token to token-123 and succeeds
    const successMsg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_TEST_7' && r.body.text.includes('Here is your search results summary')
    );
    assert.ok(successMsg);
  });

  // Test 8: Network failure resilience
  await runTest('TC-M2.8: Fallback on RTS network failure', async () => {
    resetServerState();

    mockServer.sendEvent('env-network-fail', {
      type: 'app_mention',
      text: '<@U12345> Query action_token=network-fail-token',
      user: 'U_TESTER_1',
      channel: 'C_TEST_8',
      ts: '1700000009.000000'
    });

    const warningMsg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_TEST_8' && r.body.text.includes('RTS network failure')
    );
    assert.ok(warningMsg);

    // Should still proceed and display helper block because of empty results fallback
    const infoMsg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_TEST_8' && r.body.text.includes('Info: Empty search results')
    );
    assert.ok(infoMsg);
  });

  // Test 9: Response truncation (>1000 chars)
  await runTest('TC-M2.9: Response truncation of message text exceeding 1000 chars', async () => {
    resetServerState();

    const longMessageText = 'A'.repeat(1200);
    mockServer.customMessages = [
      {
        id: 'msg-long',
        text: longMessageText,
        user: 'U_LONG',
        ts: '1700000000.000100',
        channel: 'C_TEST_9'
      }
    ];

    mockServer.sendEvent('env-long-response', {
      type: 'app_mention',
      text: '<@U12345> Query action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_TEST_9',
      ts: '1700000010.000000'
    });

    const msg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_TEST_9' && r.body.blocks
    );

    // Verify truncated message length in Block Kit
    const blocksStr = JSON.stringify(msg.body.blocks);
    assert.ok(blocksStr.includes('...[truncated]'));
    assert.ok(!blocksStr.includes('A'.repeat(1200)));
  });

  // Test 10: Empty search results
  await runTest('TC-M2.10: Empty search results handling', async () => {
    resetServerState();

    mockServer.sendEvent('env-empty-results', {
      type: 'app_mention',
      text: '<@U12345> Query action_token=empty-token',
      user: 'U_TESTER_1',
      channel: 'C_TEST_10',
      ts: '1700000011.000000'
    });

    const msg = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_TEST_10'
    );
    assert.ok(msg.body.text.includes('Info: Empty search results from RTS'));
  });

  // Clean up agent
  agentProcess.kill('SIGTERM');
  await wait(500);

  // Clean up server
  console.log('\nStopping Challenger Slack Server...');
  await mockServer.stop();
  console.log('Challenger Slack Server stopped.');

  console.log('\n--- MILESTONE 2 CHALLENGER TESTS COMPLETED ---');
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
