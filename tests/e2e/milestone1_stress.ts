import http from 'http';
import WebSocket from 'ws';
import { spawn, ChildProcess } from 'child_process';
import path from 'path';
import assert from 'assert';

const MOCK_PORT = 3003;
const AGENT_PORT = 3006;

class StressMockSlackServer {
  private server: http.Server;
  private wss: WebSocket.Server;
  private connections: WebSocket[] = [];
  public requests: { path: string; body: any; headers: any }[] = [];
  private requestCallbacks: ((req: any) => void)[] = [];
  public failPostMessage = false;

  constructor() {
    this.server = http.createServer((req, res) => this.handleHttp(req, res));
    this.wss = new WebSocket.Server({ noServer: true });

    this.server.on('upgrade', (request, socket, head) => {
      this.wss.handleUpgrade(request, socket, head, (ws) => {
        this.wss.emit('connection', ws, request);
      });
    });

    this.wss.on('connection', (ws) => {
      this.connections.push(ws);
      
      ws.send(JSON.stringify({
        type: 'hello',
        num_connections: 1,
        connection_info: { app_id: 'mock-app-stress' }
      }));

      ws.on('message', (message) => {
        try {
          const parsed = JSON.parse(message.toString());
          const req = { path: 'ws://message', body: parsed, headers: {} };
          this.requests.push(req);
          this.triggerCallbacks(req);
        } catch (e) {}
      });

      ws.on('close', () => {
        this.connections = this.connections.filter(c => c !== ws);
      });
    });
  }

  public start(): Promise<void> {
    return new Promise((resolve) => {
      this.server.listen(MOCK_PORT, () => {
        resolve();
      });
    });
  }

  public stop(): Promise<void> {
    return new Promise((resolve) => {
      for (const ws of this.connections) {
        ws.close();
      }
      this.wss.close();
      this.server.close(() => resolve());
    });
  }

  public sendEvent(envelopeId: string, event: any) {
    const envelope = {
      envelope_id: envelopeId,
      type: 'events_api',
      accepts_response_payload: true,
      payload: { event }
    };
    for (const ws of this.connections) {
      ws.send(JSON.stringify(envelope));
    }
  }

  public waitForRequest(predicate: (req: any) => boolean, timeout = 3000): Promise<any> {
    return new Promise((resolve, reject) => {
      const existing = this.requests.find(predicate);
      if (existing) return resolve(existing);

      const timer = setTimeout(() => {
        this.requestCallbacks = this.requestCallbacks.filter(c => c !== callback);
        reject(new Error('Timeout waiting for request in mock server'));
      }, timeout);

      const callback = (req: any) => {
        if (predicate(req)) {
          clearTimeout(timer);
          this.requestCallbacks = this.requestCallbacks.filter(c => c !== callback);
          resolve(req);
        }
      };
      this.requestCallbacks.push(callback);
    });
  }

  private triggerCallbacks(req: any) {
    for (const cb of this.requestCallbacks) {
      try { cb(req); } catch (e) {}
    }
  }

  private handleHttp(req: http.IncomingMessage, res: http.ServerResponse) {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      let parsedBody: any = {};
      if (body) {
        try {
          if (req.headers['content-type']?.includes('application/json')) {
            parsedBody = JSON.parse(body);
          } else {
            const params = new URLSearchParams(body);
            for (const [key, value] of params.entries()) {
              parsedBody[key] = value;
            }
          }
        } catch (e) {}
      }

      const reqRecord = {
        path: req.url || '',
        body: parsedBody,
        headers: req.headers
      };
      this.requests.push(reqRecord);
      this.triggerCallbacks(reqRecord);

      res.writeHead(200, { 'Content-Type': 'application/json' });
      if (req.url === '/api/apps.connections.open') {
        res.end(JSON.stringify({ ok: true, url: `ws://localhost:${MOCK_PORT}/websocket` }));
      } else if (req.url === '/api/chat.postMessage') {
        if (this.failPostMessage) {
          res.end(JSON.stringify({ ok: false, error: 'fatal_mock_error' }));
        } else {
          res.end(JSON.stringify({
            ok: true,
            channel: parsedBody.channel,
            ts: '1700000000.000000',
            message: { text: parsedBody.text }
          }));
        }
      } else {
        res.end(JSON.stringify({ ok: true }));
      }
    });
  }
}

async function testTokenValidation() {
  console.log('--- Testing Token Validation (Boot/Error Logging) ---');
  
  // Test Case 1: Missing SLACK_BOT_TOKEN
  const p1 = spawn('npx', ['tsx', 'src/index.ts'], {
    env: {
      ...process.env,
      SLACK_BOT_TOKEN: '',
      SLACK_APP_TOKEN: 'mock-app-token',
      PORT: AGENT_PORT.toString()
    }
  });
  let p1Err = '';
  p1.stderr.on('data', (d) => p1Err += d.toString());
  const code1 = await new Promise((resolve) => p1.on('close', resolve));
  assert.strictEqual(code1, 1);
  assert.ok(p1Err.includes('ERROR: SLACK_BOT_TOKEN environment variable is not defined.'));
  console.log('✓ TC-Token-1: Missing BOT token exits with 1 and logs correct error.');

  // Test Case 2: Missing SLACK_APP_TOKEN
  const p2 = spawn('npx', ['tsx', 'src/index.ts'], {
    env: {
      ...process.env,
      SLACK_BOT_TOKEN: 'mock-bot-token',
      SLACK_APP_TOKEN: '',
      PORT: AGENT_PORT.toString()
    }
  });
  let p2Err = '';
  p2.stderr.on('data', (d) => p2Err += d.toString());
  const code2 = await new Promise((resolve) => p2.on('close', resolve));
  assert.strictEqual(code2, 1);
  assert.ok(p2Err.includes('ERROR: SLACK_APP_TOKEN environment variable is not defined.'));
  console.log('✓ TC-Token-2: Missing APP token exits with 1 and logs correct error.');
}

async function runStressTests() {
  console.log('--- Testing App Scaffolding and Stress Conditions ---');
  
  const mockServer = new StressMockSlackServer();
  await mockServer.start();
  console.log(`Mock Slack Server listening on port ${MOCK_PORT}`);

  const agentProcess = spawn('npx', ['tsx', 'src/index.ts'], {
    env: {
      ...process.env,
      SLACK_API_URL: `http://localhost:${MOCK_PORT}/api/`,
      SLACK_BOT_TOKEN: 'xoxb-mock-stress',
      SLACK_APP_TOKEN: 'xapp-mock-stress',
      PORT: AGENT_PORT.toString()
    }
  });

  let agentOutput = '';
  let agentError = '';
  agentProcess.stdout.on('data', (d) => agentOutput += d.toString());
  agentProcess.stderr.on('data', (d) => agentError += d.toString());

  // Wait for Socket Mode connection
  await new Promise(resolve => setTimeout(resolve, 3000));
  assert.ok(agentOutput.includes('Chiebukuro Slack Agent is running in Socket Mode'));
  console.log('✓ TC-Boot: Agent boots cleanly in Socket Mode and prints startup log.');

  try {
    // 1. Onboarding App Mention
    console.log('Testing App Onboarding Mention...');
    mockServer.sendEvent('mention-1', {
      type: 'app_mention',
      text: '<@U12345> hello',
      user: 'U_USER_1',
      channel: 'C_CHANNEL_1',
      ts: '1700000001.000000'
    });
    
    let req = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_CHANNEL_1'
    );
    assert.ok(req.body.text.includes('Welcome to Chiebukuro Agent'));
    assert.ok(req.body.blocks && req.body.blocks.length > 0);
    console.log('✓ TC-Onboarding-Mention: Mention triggers correct onboarding Blocks.');

    // 2. Onboarding DM
    console.log('Testing Direct Message Onboarding...');
    mockServer.sendEvent('dm-1', {
      type: 'message',
      channel_type: 'im',
      text: 'help',
      user: 'U_USER_1',
      channel: 'D_IM_1',
      ts: '1700000002.000000'
    });

    req = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'D_IM_1'
    );
    assert.ok(req.body.text.includes('Welcome to Chiebukuro Agent'));
    console.log('✓ TC-Onboarding-DM: DM triggers correct onboarding.');

    // 3. Fallback Response (General Message)
    console.log('Testing Fallback Mention...');
    mockServer.sendEvent('mention-fallback', {
      type: 'app_mention',
      text: '<@U12345> query search context',
      user: 'U_USER_1',
      channel: 'C_CHANNEL_1',
      ts: '1700000003.000000'
    });

    req = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.text.includes('operational')
    );
    assert.ok(req.body.text.includes('operational. Ready for RTS query processing in Milestone 2.'));
    console.log('✓ TC-Fallback-Mention: Non-onboarding mention triggers fallback scaffolding message.');

    // 4. Edge Case: Empty Message text in DM
    console.log('Testing Edge Case: Empty DM text...');
    mockServer.sendEvent('dm-empty', {
      type: 'message',
      channel_type: 'im',
      text: '', // Empty text
      user: 'U_USER_1',
      channel: 'D_IM_1',
      ts: '1700000004.000000'
    });
    // Bolt handles it without crashing because it enforces type checking on message event handlers.
    // Wait slightly to verify no crash and no message is sent (since message checks msg.text === 'string' and trim,
    // wait, if msg.text is "" then trim() is "", which goes to fallback "Received DM". But since length > 0 check is not present,
    // let's verify if a response is posted).
    // Let's check:
    req = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'D_IM_1' && r.body.text.includes('Received DM: ""')
    );
    assert.ok(req);
    console.log('✓ TC-Edge-Empty-DM: Empty DM handled safely without crashing, posts fallback.');

    // 5. Edge Case: Extreme text sizes
    console.log('Testing Edge Case: Extreme text size mention (500KB)...');
    const hugeText = '<@U12345> ' + 'A'.repeat(500000);
    mockServer.sendEvent('mention-huge', {
      type: 'app_mention',
      text: hugeText,
      user: 'U_USER_1',
      channel: 'C_CHANNEL_1',
      ts: '1700000005.000000'
    });

    req = await mockServer.waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_CHANNEL_1' && r.body.text.includes('Received mention:')
    );
    assert.ok(req);
    console.log('✓ TC-Edge-Huge-Text: 500KB message processed successfully without crashing or out-of-memory.');

    // 6. Stress Case: Rapidly repeated mentions (Concurrency 50 requests)
    console.log('Testing Stress Case: 50 concurrent mentions...');
    const startTime = Date.now();
    const concurrentCount = 50;
    
    // Clear old postMessage requests
    mockServer.requests = mockServer.requests.filter(r => r.path !== '/api/chat.postMessage');

    for (let i = 0; i < concurrentCount; i++) {
      mockServer.sendEvent(`stress-${i}`, {
        type: 'app_mention',
        text: `<@U12345> concurrent test ${i}`,
        user: `U_USER_STRESS_${i}`,
        channel: `C_STRESS_${i}`,
        ts: `1700000100.${i.toString().padStart(6, '0')}`
      });
    }

    // Wait for all 50 responses
    console.log('Waiting for responses...');
    for (let i = 0; i < concurrentCount; i++) {
      await mockServer.waitForRequest(
        (r) => r.path === '/api/chat.postMessage' && r.body.channel === `C_STRESS_${i}`,
        5000
      );
    }
    console.log(`✓ TC-Stress-Concurrency: Successfully processed ${concurrentCount} concurrent mentions in ${Date.now() - startTime}ms.`);

    // 7. Error Logging validation: Web API call failure
    console.log('Testing Error Logging: postMessage failing...');
    mockServer.failPostMessage = true;
    agentError = ''; // reset agent error buffer

    mockServer.sendEvent('mention-fail', {
      type: 'app_mention',
      text: '<@U12345> hello',
      user: 'U_USER_1',
      channel: 'C_CHANNEL_FAIL',
      ts: '1700000006.000000'
    });

    // Wait to allow error handling and logging
    await new Promise(resolve => setTimeout(resolve, 2000));
    assert.ok(agentError.includes('Error handling app_mention event:') || agentError.includes('fatal_mock_error'));
    console.log('✓ TC-Error-Logging: Failed API call logged correctly in stderr without crashing.');

  } finally {
    // Teardown
    console.log('Tearing down...');
    agentProcess.kill('SIGTERM');
    await mockServer.stop();
  }
}

async function main() {
  try {
    await testTokenValidation();
    await runStressTests();
    console.log('\n====================================');
    console.log('  ALL VERIFICATION TESTS PASSED!    ');
    console.log('====================================');
    process.exit(0);
  } catch (err: any) {
    console.error('\n====================================');
    console.error('  VERIFICATION TESTS FAILED!        ');
    console.error('====================================');
    console.error(err);
    process.exit(1);
  }
}

main();
