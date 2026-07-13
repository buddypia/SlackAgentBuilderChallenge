import path from 'path';
import assert from 'assert';
import fs from 'fs';
import os from 'os';

// Setup isolated tmpdir to avoid concurrent race conditions on mock-behavior.json
const customTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'challenger-m4-2-'));
os.tmpdir = () => customTmpDir;
process.env.TMPDIR = customTmpDir;

const WIKI_TEMP_DIR = path.resolve(__dirname, 'temp_wiki_m4');
const HANGING_CLI_PATH = path.resolve(__dirname, 'temp_hanging_cli.ts');
const OVERFLOW_CLI_PATH = path.resolve(__dirname, 'temp_overflow_cli.ts');
const PID_FILE = path.join(os.tmpdir(), 'spawned_pid.txt');

// Spy on setTimeout and clearTimeout to verify timer lifecycles
const originalSetTimeout = global.setTimeout;
const originalClearTimeout = global.clearTimeout;
const activeTimers = new Set<NodeJS.Timeout>();

(global as any).setTimeout = function(cb: any, ms: any, ...args: any[]) {
  let timer: NodeJS.Timeout;
  const wrappedCb = () => {
    if (timer) {
      activeTimers.delete(timer);
    }
    return cb();
  };
  timer = originalSetTimeout(wrappedCb, ms, ...args);
  activeTimers.add(timer);
  return timer;
};

(global as any).clearTimeout = function(timer: any) {
  if (timer) {
    activeTimers.delete(timer);
  }
  return originalClearTimeout(timer);
};

function getBehaviorFile() {
  return path.join(os.tmpdir(), 'mock-behavior.json');
}

function setMockBehavior(behaviors: { wiki?: string }) {
  const filePath = getBehaviorFile();
  fs.writeFileSync(filePath, JSON.stringify(behaviors));
}

function clearMockBehavior() {
  const filePath = getBehaviorFile();
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (e) {}
  }
}

async function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTests() {
  console.log('--- STARTING MILESTONE 4 WIKI CLI CHALLENGER TESTS ---');
  
  // Import runWikiCli
  const { runWikiCli } = await import('../src/wiki/cli');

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
      console.error("Diagnostic error details:", {
        message: err.message,
        stack: err.stack,
        code: err.code,
        name: err.name
      });
    }
  };

  // Setup environment variables for tests
  process.env.WIKI_TEMP_DIR = WIKI_TEMP_DIR;
  process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');

  // Helper to cleanup temp wiki directory, PID files, and potential injected files
  const cleanup = () => {
    clearMockBehavior();
    if (fs.existsSync(WIKI_TEMP_DIR)) {
      fs.rmSync(WIKI_TEMP_DIR, { recursive: true, force: true });
    }
    if (fs.existsSync(HANGING_CLI_PATH)) {
      fs.unlinkSync(HANGING_CLI_PATH);
    }
    if (fs.existsSync(OVERFLOW_CLI_PATH)) {
      fs.unlinkSync(OVERFLOW_CLI_PATH);
    }
    if (fs.existsSync(PID_FILE)) {
      try {
        const pid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
        if (!isNaN(pid)) {
          process.kill(pid, 'SIGKILL');
        }
      } catch (e) {}
      try {
        fs.unlinkSync(PID_FILE);
      } catch (e) {}
    }
    const injectedFile = path.resolve(__dirname, '../test_injected_cmd_injection');
    if (fs.existsSync(injectedFile)) {
      fs.unlinkSync(injectedFile);
      console.log(`[CLEANUP] Deleted unexpected injected file!`);
    }
  };

  try {
    // ----------------------------------------------------
    // Test Case 1: Command Injection Resilience
    // ----------------------------------------------------
    await runTest('TC-M4.1: Command Injection Resilience (&& control)', async () => {
      cleanup();
      const injectedFile = path.resolve(__dirname, '../test_injected_cmd_injection');
      
      // Attempting command injection in the argument
      const payload = `http://example.com/file && touch ${injectedFile}`;
      const res = await runWikiCli('save', payload);
      
      // Verify that the CLI command completed successfully as expected
      assert.ok(res.status === 'success');
      
      // Verify that the touch command WAS NOT executed
      assert.strictEqual(fs.existsSync(injectedFile), false, 'Command injection vulnerability detected: injected command was executed!');
      
      // Verify the file was safely saved with escaped filename
      const escapedName = payload.replace(/[^a-zA-Z0-9]/g, '_') + '.md';
      const expectedPath = path.join(WIKI_TEMP_DIR, 'sources', escapedName);
      assert.ok(fs.existsSync(expectedPath), `Expected file to exist at ${expectedPath}`);
    });

    await runTest('TC-M4.2: Command Injection Resilience (; and || controls)', async () => {
      cleanup();
      const injectedFile = path.resolve(__dirname, '../test_injected_cmd_injection');
      
      // Payloads with ; and ||
      const payloadSemiCol = `http://example.com/file; touch ${injectedFile}`;
      const resSemi = await runWikiCli('save', payloadSemiCol);
      assert.ok(resSemi.status === 'success');
      assert.strictEqual(fs.existsSync(injectedFile), false, 'Command injection (; payload) was executed!');

      const payloadOr = `http://example.com/file || touch ${injectedFile}`;
      const resOr = await runWikiCli('save', payloadOr);
      assert.ok(resOr.status === 'success');
      assert.strictEqual(fs.existsSync(injectedFile), false, 'Command injection (|| payload) was executed!');
    });

    await runTest('TC-M4.3: Command Injection Resilience (backticks and $() controls)', async () => {
      cleanup();
      const injectedFile = path.resolve(__dirname, '../test_injected_cmd_injection');
      
      const payloadBacktick = `http://example.com/file \`touch ${injectedFile}\``;
      const resBack = await runWikiCli('save', payloadBacktick);
      assert.ok(resBack.status === 'success');
      assert.strictEqual(fs.existsSync(injectedFile), false, 'Command injection (backtick payload) was executed!');

      const payloadDollar = `http://example.com/file $(touch ${injectedFile})`;
      const resDollar = await runWikiCli('save', payloadDollar);
      assert.ok(resDollar.status === 'success');
      assert.strictEqual(fs.existsSync(injectedFile), false, 'Command injection ($(command) payload) was executed!');
    });

    // ----------------------------------------------------
    // Test Case 2: Timeout Handling & Timer Clearance
    // ----------------------------------------------------
    await runTest('TC-M4.4: Process is killed correctly on timeout', async () => {
      cleanup();
      
      // Write a hanging script that records its own process ID
      const hangingScript = `
        import fs from 'fs';
        fs.writeFileSync(${JSON.stringify(PID_FILE)}, process.pid.toString(), 'utf8');
        setTimeout(() => {}, 1000000);
      `;
      fs.writeFileSync(HANGING_CLI_PATH, hangingScript, 'utf8');
      process.env.WIKI_CLI_PATH = HANGING_CLI_PATH;

      const startTime = Date.now();
      try {
        await runWikiCli('save', 'http://example.com', 3000);
        assert.fail('Expected timeout rejection, but resolved!');
      } catch (err: any) {
        console.log(`[DIAG TC-4.4] Rejected with:`, err.message);
        assert.match(err.message, /CLI command timeout/);
      }
      const elapsed = Date.now() - startTime;
      assert.ok(elapsed >= 2900 && elapsed < 5000, `Expected timeout in ~3000ms, got ${elapsed}ms`);

      // Wait a short moment for OS to terminate the processes asynchronously
      await wait(100);

      // Read PID file
      assert.ok(fs.existsSync(PID_FILE), 'PID file was not written by the child process');
      const pid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
      assert.ok(!isNaN(pid), 'Invalid PID read from file');

      // Verify that the process is dead (or alive, indicating the leak)
      let processWasKilled = false;
      try {
        process.kill(pid, 0);
      } catch (err: any) {
        if (err.code === 'ESRCH') {
          processWasKilled = true;
        }
      }

      // Cleanup leaked process immediately
      if (!processWasKilled) {
        try {
          process.kill(pid, 'SIGKILL');
          console.log(`[CLEANUP] Terminated leaked grandchild process with PID ${pid}`);
        } catch (e) {}
      }

      assert.ok(processWasKilled, `Resource Leak: Grandchild process (PID ${pid}) was not terminated when parent (npx) was killed!`);
    });

    await runTest('TC-M4.5: Timeout timer is cleared on successful execution', async () => {
      cleanup();
      process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');
      activeTimers.clear();
      
      console.log(`[DIAG TC-4.5] Active timers count before:`, activeTimers.size);
      const res = await runWikiCli('save', 'http://example.com');
      console.log(`[DIAG TC-4.5] Active timers count after:`, activeTimers.size);
      assert.ok(res.status === 'success');

      // Wait a short moment to ensure callbacks have run
      await wait(50);

      // Verify that no timers remain active
      assert.strictEqual(activeTimers.size, 0, 'Timeout timer was not cleared on successful completion!');
    });

    await runTest('TC-M4.6: Timeout timer is cleared on error execution', async () => {
      cleanup();
      process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');
      setMockBehavior({ wiki: 'permissions_error' });
      activeTimers.clear();

      try {
        await runWikiCli('save', 'http://example.com');
        assert.fail('Expected rejection');
      } catch (err) {
        console.log(`[DIAG TC-4.6] Rejected as expected`);
      }

      // Wait a short moment
      await wait(50);

      // Verify that no timers remain active
      assert.strictEqual(activeTimers.size, 0, 'Timeout timer was not cleared on error completion!');
    });

    // ----------------------------------------------------
    // Test Case 3: Expected Error Handling & Console Log Pollution Mitigation
    // ----------------------------------------------------
    await runTest('TC-M4.7: Expected permissions error does not pollute console', async () => {
      cleanup();
      process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');
      setMockBehavior({ wiki: 'permissions_error' });

      // Spy on console.error
      const originalConsoleError = console.error;
      let errorLogs: string[] = [];
      console.error = (...args: any[]) => {
        errorLogs.push(args.join(' '));
      };

      try {
        const val = await runWikiCli('save', 'http://example.com');
        console.log(`[DIAG] runWikiCli resolved to:`, val);
        assert.fail('Expected runWikiCli to reject, but it resolved!');
      } catch (err: any) {
        assert.match(err.message, /Wiki file write permissions error/);
      } finally {
        console.error = originalConsoleError;
      }

      // Assert no log pollution occurred
      const hasPollution = errorLogs.some(log => log.includes('[Agent ERR]'));
      assert.strictEqual(hasPollution, false, `Console log pollution detected! Logs: ${JSON.stringify(errorLogs)}`);
    });

    await runTest('TC-M4.8: Simulated distill failure does not pollute console', async () => {
      cleanup();
      process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');
      setMockBehavior({ wiki: 'fail' });

      const originalConsoleError = console.error;
      let errorLogs: string[] = [];
      console.error = (...args: any[]) => {
        errorLogs.push(args.join(' '));
      };

      try {
        const val = await runWikiCli('save', 'http://example.com');
        console.log(`[DIAG TC-4.8] Resolved to:`, val);
        assert.fail('Expected simulated failure rejection, but resolved!');
      } catch (err: any) {
        assert.match(err.message, /Simulated distill failure/);
      } finally {
        console.error = originalConsoleError;
      }

      const hasPollution = errorLogs.some(log => log.includes('[Agent ERR]'));
      assert.strictEqual(hasPollution, false, `Console log pollution detected under simulated failure!`);
    });

    await runTest('TC-M4.9: Unexpected errors ARE logged to console.error', async () => {
      cleanup();
      
      // Temporarily mock an unexpected error by setting invalid cli path
      process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'nonexistent_cli_path_for_test.sh');

      const originalConsoleError = console.error;
      let errorLogs: string[] = [];
      console.error = (...args: any[]) => {
        errorLogs.push(args.join(' '));
      };

      try {
        await assert.rejects(
          runWikiCli('save', 'http://example.com')
        );
      } finally {
        console.error = originalConsoleError;
        // Restore WIKI_CLI_PATH
        process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');
      }

      // Assert that the unexpected error was indeed logged
      const hasErrorLog = errorLogs.some(log => log.includes('[Agent ERR] execFile failed'));
      assert.ok(hasErrorLog, 'Expected unexpected error to be logged to console.error, but it was not.');
    });

    await runTest('TC-M4.10: Very large argument (high load text) does not crash the agent', async () => {
      cleanup();
      process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');
      
      // Construct a large argument (e.g. 100KB)
      const largePayload = 'A'.repeat(100 * 1024);
      const res = await runWikiCli('scaffold', largePayload);
      assert.ok(res.status === 'success');
      
      // Verify that the file was successfully written
      const expectedPath = path.join(WIKI_TEMP_DIR, 'concepts', 'index.md');
      assert.ok(fs.existsSync(expectedPath));
    });

    await runTest('TC-M4.11: Extremely large stdout (maxBuffer overflow) is handled gracefully', async () => {
      cleanup();
      
      const overflowScript = `
        console.log('A'.repeat(3 * 1024 * 1024)); // 3MB output to trigger maxBuffer (default 1MB)
      `;
      fs.writeFileSync(OVERFLOW_CLI_PATH, overflowScript, 'utf8');
      process.env.WIKI_CLI_PATH = OVERFLOW_CLI_PATH;

      try {
        await runWikiCli('save', 'http://example.com');
        assert.fail('Expected rejection due to maxBuffer limit, but resolved!');
      } catch (err: any) {
        console.log('[DIAG TC-4.11] Rejected as expected with:', err.message);
        assert.ok(err.message.includes('maxBuffer') || err.message.includes('spawn') || err.message.includes('ENOBUFS') || err.message.includes('Unexpected token'));
      }
    });

  } finally {
    cleanup();
  }

  console.log('\n--- MILESTONE 4 WIKI CLI CHALLENGER TESTS COMPLETED ---');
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
