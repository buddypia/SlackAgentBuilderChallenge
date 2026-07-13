import path from 'path';
import assert from 'assert';
import fs from 'fs';
import os from 'os';
import { execFileSync } from 'child_process';

// Setup isolated tmpdir to avoid concurrent race conditions on mock-behavior.json
const customTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'challenger-m4-stress-'));
os.tmpdir = () => customTmpDir;
process.env.TMPDIR = customTmpDir;

const WIKI_TEMP_DIR = path.resolve(__dirname, 'temp_wiki_m4_stress');
const HANGING_CLI_PATH = path.resolve(__dirname, 'temp_hanging_cli_stress.ts');
const PID_FILE = path.join(os.tmpdir(), 'spawned_pid_stress.txt');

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
  console.log('--- STARTING MILESTONE 4 STRESS TESTS ---');
  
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

  // Helper to cleanup
  const cleanup = () => {
    clearMockBehavior();
    if (fs.existsSync(WIKI_TEMP_DIR)) {
      fs.rmSync(WIKI_TEMP_DIR, { recursive: true, force: true });
    }
    if (fs.existsSync(HANGING_CLI_PATH)) {
      fs.unlinkSync(HANGING_CLI_PATH);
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
    const injectedFile = path.resolve(__dirname, '../test_injected_cmd_injection_stress');
    if (fs.existsSync(injectedFile)) {
      fs.unlinkSync(injectedFile);
    }
  };

  try {
    // 1. TIMEOUT & GRANDCHILD LEAK TESTS
    await runTest('STRESS-1: Timeout & Grandchild Process Leak Check', async () => {
      cleanup();
      
      // Write a script that writes its PID to a file and hangs
      const hangingScript = `
        import fs from 'fs';
        fs.writeFileSync(${JSON.stringify(PID_FILE)}, process.pid.toString(), 'utf8');
        setTimeout(() => {}, 1000000);
      `;
      fs.writeFileSync(HANGING_CLI_PATH, hangingScript, 'utf8');
      process.env.WIKI_CLI_PATH = HANGING_CLI_PATH;

      const startTime = Date.now();
      try {
        await runWikiCli('save', 'http://example.com', 2000);
        assert.fail('Expected timeout rejection, but resolved!');
      } catch (err: any) {
        console.log(`[DIAG] Rejected with:`, err.message);
        assert.match(err.message, /CLI command timeout/);
      }
      const elapsed = Date.now() - startTime;
      assert.ok(elapsed >= 1900 && elapsed < 4000, `Expected timeout in ~2000ms, got ${elapsed}ms`);

      // Verify that the grandchild process is dead
      assert.ok(fs.existsSync(PID_FILE), 'PID file was not written by the child process');
      const pid = parseInt(fs.readFileSync(PID_FILE, 'utf8').trim(), 10);
      assert.ok(!isNaN(pid), 'Invalid PID read from file');

      // Wait a short delay to allow signal delivery and process teardown
      await wait(500);

      let processWasKilled = false;
      try {
        process.kill(pid, 0);
      } catch (err: any) {
        if (err.code === 'ESRCH') {
          processWasKilled = true;
        }
      }

      if (!processWasKilled) {
        try {
          process.kill(pid, 'SIGKILL');
          console.log(`[CLEANUP] Terminated leaked process with PID ${pid}`);
        } catch (e) {}
      }

      assert.ok(processWasKilled, `Resource Leak: Grandchild process (PID ${pid}) was not terminated when parent (npx) was killed!`);
    });

    // 2. TIMER LEAK CHECKS
    await runTest('STRESS-2: Timeout Timer Clearance on Success/Error/Timeout', async () => {
      cleanup();
      process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');
      
      // Success case
      activeTimers.clear();
      await runWikiCli('save', 'http://example.com');
      await wait(50);
      assert.strictEqual(activeTimers.size, 0, 'Timer leaked on success');

      // Error case
      setMockBehavior({ wiki: 'fail' });
      activeTimers.clear();
      try {
        await runWikiCli('save', 'http://example.com');
      } catch (e) {}
      await wait(50);
      assert.strictEqual(activeTimers.size, 0, 'Timer leaked on error');
    });

    // 3. MALFORMED INPUT & OUTPUT TESTS
    await runTest('STRESS-3: Invalid JSON Output Handling', async () => {
      cleanup();
      
      // Create a mock script that returns invalid JSON
      const badJsonScript = `
        console.log("Not a JSON object");
        process.exit(0);
      `;
      fs.writeFileSync(HANGING_CLI_PATH, badJsonScript, 'utf8');
      process.env.WIKI_CLI_PATH = HANGING_CLI_PATH;

      try {
        await runWikiCli('save', 'http://example.com');
        assert.fail('Expected parsing failure');
      } catch (err: any) {
        console.log('[DIAG] Rejected with error:', err.message);
        assert.match(err.message, /Invalid markdown format/);
      }
    });

    await runTest('STRESS-4: Empty Output Handling', async () => {
      cleanup();
      
      const emptyScript = `
        process.exit(0);
      `;
      fs.writeFileSync(HANGING_CLI_PATH, emptyScript, 'utf8');
      process.env.WIKI_CLI_PATH = HANGING_CLI_PATH;

      try {
        await runWikiCli('save', 'http://example.com');
        assert.fail('Expected parsing failure for empty stdout');
      } catch (err: any) {
        console.log('[DIAG] Rejected with error:', err.message);
        assert.match(err.message, /Invalid markdown format/);
      }
    });

    // 4. VERY LARGE WIKI TEXT & INPUTS
    await runTest('STRESS-5: Very Large Output (Buffer Limit Test)', async () => {
      cleanup();
      
      // Default maxBuffer is 1024 * 1024 bytes (1MB)
      // Let's create a script that outputs ~1.5MB of valid JSON
      const largeScript = `
        const largeStr = 'A'.repeat(1.5 * 1024 * 1024);
        const output = JSON.stringify({ status: "success", data: largeStr }) + '\\n';
        if (!process.stdout.write(output)) {
          process.stdout.once('drain', () => process.exit(0));
        } else {
          process.exit(0);
        }
      `;
      fs.writeFileSync(HANGING_CLI_PATH, largeScript, 'utf8');
      process.env.WIKI_CLI_PATH = HANGING_CLI_PATH;

      try {
        await runWikiCli('save', 'http://example.com');
        console.log('[DIAG] Successfully read large buffer!');
      } catch (err: any) {
        console.log('[DIAG] Large buffer failed as expected (buffer limit or parse error):', err.message);
        assert.ok(err.message.includes('maxBuffer') || err.message.includes('buffer'), `Unexpected failure reason: ${err.message}`);
      }
    });

    await runTest('STRESS-6: Very Large Input Arguments', async () => {
      cleanup();
      process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'e2e/mocks/wiki-cli.ts');
      
      // Pass a very long argument (e.g. 500KB)
      const longArg = 'B'.repeat(500 * 1024);
      try {
        const res = await runWikiCli('save', longArg);
        assert.strictEqual(res.status, 'success');
      } catch (err: any) {
        console.error('[DIAG] Long argument failed:', err.message);
        throw err;
      }
    });

    // 5. NONEXISTENT CLI PATHS
    await runTest('STRESS-7: Nonexistent CLI Path Handling', async () => {
      cleanup();
      process.env.WIKI_CLI_PATH = path.resolve(__dirname, 'nonexistent_file_does_not_exist_xyz.ts');
      
      try {
        await runWikiCli('save', 'http://example.com');
        assert.fail('Expected nonexistent CLI path to fail');
      } catch (err: any) {
        console.log('[DIAG] Rejected with error:', err.message);
        assert.ok(err.message.includes('ENOENT') || err.message.includes('failed') || err.message.includes('cannot find module') || err.message.includes('not found'));
      }
    });

  } finally {
    cleanup();
  }

  console.log('\n--- MILESTONE 4 STRESS TESTS COMPLETED ---');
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
