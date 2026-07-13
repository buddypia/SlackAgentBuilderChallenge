import { McpClient } from '../src/mcp/client';
import path from 'path';
import assert from 'assert';
import fs from 'fs';
import os from 'os';

const mcpMockPath = path.resolve(__dirname, 'e2e/mocks/mcp-server.ts');

function getBehaviorFile() {
  return path.join(os.tmpdir(), 'mock-behavior.json');
}

function setMockBehavior(behaviors: { mcp?: string; wiki?: string }) {
  const filePath = getBehaviorFile();
  fs.writeFileSync(filePath, JSON.stringify(behaviors));
  console.log(`[TEST HELP] Set mock behavior to:`, behaviors);
}

function clearMockBehavior() {
  const filePath = getBehaviorFile();
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      console.log(`[TEST HELP] Cleared mock behavior file.`);
    } catch (e) {
      console.error(`[TEST HELP] Failed to delete behavior file:`, e);
    }
  }
}

function printCurrentBehavior() {
  const filePath = getBehaviorFile();
  if (fs.existsSync(filePath)) {
    console.log(`[TEST HELP] Current behavior file content:`, fs.readFileSync(filePath, 'utf8'));
  } else {
    console.log(`[TEST HELP] Current behavior file does not exist.`);
  }
}

async function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('--- STARTING MILESTONE 3 MCP CLIENT CHALLENGER TESTS ---');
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

  // Test Case 1: Standard Handshake Sequence
  await runTest('TC-M3.1: Standard initialize -> initialized -> tools/list handshake', async () => {
    clearMockBehavior();
    printCurrentBehavior();
    const client = new McpClient(mcpMockPath);
    try {
      await client.start();
      assert.strictEqual((client as any).isInitialized, true);
      assert.strictEqual((client as any).isInitializing, false);
    } finally {
      client.stop();
    }
  });

  // Test Case 2: callTool lazy re-initialization before start
  await runTest('TC-M3.2: callTool lazy re-initialization before start', async () => {
    clearMockBehavior();
    const client = new McpClient(mcpMockPath);
    try {
      assert.strictEqual((client as any).process, null);
      // Calling callTool before start() should trigger lazy re-initialization and succeed
      const res = await client.callTool('search_context', { query: 'test' });
      assert.ok(res.content[0].text.includes('Jason'));
      assert.strictEqual((client as any).isInitialized, true);
    } finally {
      client.stop();
    }
  });

  // Test Case 2b: callTool rejects if lazy re-initialization fails
  await runTest('TC-M3.2b: callTool rejects if lazy re-initialization fails', async () => {
    setMockBehavior({ mcp: 'crash' });
    const client = new McpClient(mcpMockPath);
    try {
      await assert.rejects(
        client.callTool('search_context', { query: 'test' }),
        /MCP process is not running, and lazy re-initialization failed/
      );
    } finally {
      client.stop();
      clearMockBehavior();
    }
  });

  // Test Case 2c: callTool rejects if called during active handshake (uninitialized guard)
  await runTest('TC-M3.2c: callTool rejects if called during active handshake', async () => {
    clearMockBehavior();
    const client = new McpClient(mcpMockPath);
    try {
      const startPromise = client.start();
      // start() has spawned the process but handshake is pending.
      // calling callTool now should reject because process is not null but isInitialized is false.
      await assert.rejects(
        client.callTool('search_context', { query: 'test' }),
        /MCP process is not running or not initialized/
      );
      await startPromise;
    } finally {
      client.stop();
    }
  });

  // Test Case 3: Concurrent start calls return same promise and do not spawn multiple processes
  await runTest('TC-M3.3: Concurrent start calls return same promise', async () => {
    clearMockBehavior();
    const client = new McpClient(mcpMockPath);
    try {
      const p1 = client.start();
      const p2 = client.start();
      
      // Attach catch handlers to prevent uncaught promise rejection on abort
      p1.catch(() => {});
      p2.catch(() => {});

      const initPromise1 = (client as any).initPromise;
      const initPromise2 = (client as any).initPromise;
      
      assert.ok(initPromise1);
      assert.strictEqual(initPromise1, initPromise2);
      
      await p1;
      assert.strictEqual((client as any).isInitialized, true);
    } finally {
      client.stop();
    }
  });

  // Test Case 4: callTool success and lazy re-initialization after stop
  await runTest('TC-M3.4: callTool success and lazy re-initialization after stop', async () => {
    clearMockBehavior();
    const client = new McpClient(mcpMockPath);
    try {
      await client.start();
      const res = await client.callTool('search_context', { query: 'test' });
      assert.ok(res.content[0].text.includes('Jason'));
      
      client.stop();
      assert.strictEqual((client as any).process, null);
      
      // Should lazily re-initialize and succeed
      const res2 = await client.callTool('search_context', { query: 'test' });
      assert.ok(res2.content[0].text.includes('Jason'));
      assert.strictEqual((client as any).isInitialized, true);
    } finally {
      client.stop();
    }
  });

  // Test Case 5: Handling of malformed JSON from MCP server stdout
  await runTest('TC-M3.5: Handling of malformed JSON from MCP server stdout', async () => {
    clearMockBehavior();
    const client = new McpClient(mcpMockPath);
    try {
      await client.start();
      
      // Capture console.error
      const originalConsoleError = console.error;
      let loggedMalformed = false;
      console.error = (...args: any[]) => {
        if (args.join(' ').includes('MCP received malformed JSON-RPC message')) {
          loggedMalformed = true;
        }
        originalConsoleError(...args);
      };

      setMockBehavior({ mcp: 'malformed' });
      
      // We send a call, which will trigger the malformed response
      await assert.rejects(
        client.callTool('search_context', { query: 'test' }, 500),
        /MCP query timeout/
      );
      
      console.error = originalConsoleError;
      assert.ok(loggedMalformed, "Should log malformed JSON error on console.error");
    } finally {
      client.stop();
      clearMockBehavior();
    }
  });

  // Test Case 6: Query timeouts and pending request cleanup
  await runTest('TC-M3.6: MCP query timeouts and cleanup', async () => {
    clearMockBehavior();
    const client = new McpClient(mcpMockPath);
    try {
      await client.start();
      setMockBehavior({ mcp: 'timeout' });
      
      const startTime = Date.now();
      await assert.rejects(
        client.callTool('search_context', { query: 'test' }, 200),
        /MCP query timeout/
      );
      const duration = Date.now() - startTime;
      assert.ok(duration >= 190 && duration < 800, `Expected timeout duration to be around 200ms, got ${duration}ms`);
      
      // Check that pending request was cleaned up
      assert.strictEqual((client as any).pendingRequests.size, 0);
    } finally {
      client.stop();
      clearMockBehavior();
    }
  });

  // Test Case 7: Exit/crash cleanup (rejects pending requests)
  await runTest('TC-M3.7: Rejects pending requests on process crash/exit', async () => {
    clearMockBehavior();
    const client = new McpClient(mcpMockPath);
    try {
      await client.start();
      
      // We want to trigger a pending request that won't resolve immediately
      setMockBehavior({ mcp: 'timeout' });
      const promise = client.callTool('search_context', { query: 'test' }, 5000);
      
      // Manually kill the process to simulate a sudden crash
      (client as any).process.kill('SIGKILL');
      
      await assert.rejects(
        promise,
        /MCP process exited/
      );
    } finally {
      client.stop();
      clearMockBehavior();
    }
  });

  // Test Case 8: Restart limit (5) and exponential backoff
  await runTest('TC-M3.8: MCP server restart limit of 5 and exponential backoff', async () => {
    clearMockBehavior();
    // Pre-set behavior to crash so the MCP server crashes on start
    setMockBehavior({ mcp: 'crash' });
    const client = new McpClient(mcpMockPath);
    
    // Speed up restart delay for testing
    (client as any).restartDelay = 50; 
    
    try {
      // The start() call should reject immediately because the first process crashes
      await assert.rejects(
        client.start(),
        /MCP process exited with code 1/
      );
      
      console.log('Waiting for restarts to complete...');
      // Delays: 50ms (att 1), 100ms (att 2), 200ms (att 3), 400ms (att 4), 800ms (att 5)
      // Total backoff delay: 1550ms. Since spawning has overhead, we wait 5000ms to be safe.
      await wait(5000);
      
      // Verify restart attempts reached exactly 5
      assert.strictEqual((client as any).restartAttempts, 5);
      
      // Verify it stops spawning (process is null)
      assert.strictEqual((client as any).process, null);
    } finally {
      client.stop();
      clearMockBehavior();
    }
  });

  console.log('\n--- MILESTONE 3 MCP CLIENT CHALLENGER TESTS COMPLETED ---');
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
