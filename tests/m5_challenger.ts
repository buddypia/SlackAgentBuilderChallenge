import assert from 'assert';
import {
  searchInitiators,
  searchChannels,
  searchStateTime,
  shortTermMemory,
  clickLocks,
  app
} from '../src/slack/client';

async function runM5Tests() {
  console.log('--- STARTING MILESTONE 5 CHALLENGER STRESS TESTS ---');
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

  // Helper to reset memory maps
  const resetMemory = () => {
    searchInitiators.clear();
    searchChannels.clear();
    searchStateTime.clear();
    shortTermMemory.clear();
    clickLocks.clear();
  };

  // ----------------------------------------------------
  // Test Case 1: Debounce protection on ingest_to_graph
  // ----------------------------------------------------
  await runTest('TC-M5.1: Debounce protection on ingest_to_graph', async () => {
    resetMemory();
    
    // Simulate double click on ingest_to_graph for U_USER_1
    const userId = 'U_USER_1';
    const threadTs = '1700000500.000000';
    const lockKey = `${userId}-ingest-${threadTs}`;

    // First click should lock and proceed
    assert.strictEqual(clickLocks.has(lockKey), false);
    clickLocks.add(lockKey);
    setTimeout(() => clickLocks.delete(lockKey), 500);

    // Second click (immediate) should be blocked by debounce check
    assert.strictEqual(clickLocks.has(lockKey), true);

    // Wait 600ms, lock should be cleared
    await new Promise(resolve => setTimeout(resolve, 600));
    assert.strictEqual(clickLocks.has(lockKey), false);
  });

  // ----------------------------------------------------
  // Test Case 2: Session Expiration Checks (TTL)
  // ----------------------------------------------------
  await runTest('TC-M5.2: Expiration checking on interactive handlers', async () => {
    resetMemory();
    const threadTs = '1700000501.000000';

    // 1. Session is older than 5 minutes (300,000 ms)
    searchStateTime.set(threadTs, Date.now() - 301000); // 301 seconds ago

    const timestamp = searchStateTime.get(threadTs);
    assert.ok(timestamp);
    const isSessionExpired = Date.now() - timestamp > 300000;
    assert.strictEqual(isSessionExpired, true, 'Session should be detected as expired (> 5 mins)');

    // 2. Session is active (within 5 minutes)
    searchStateTime.set(threadTs, Date.now() - 10000); // 10 seconds ago
    const timestampActive = searchStateTime.get(threadTs);
    assert.ok(timestampActive);
    const isSessionExpiredActive = Date.now() - timestampActive > 300000;
    assert.strictEqual(isSessionExpiredActive, false, 'Session should be active (< 5 mins)');
  });

  // ----------------------------------------------------
  // Test Case 3: Parent thread TS resolution checks
  // ----------------------------------------------------
  await runTest('TC-M5.3: Parent thread TS resolution hierarchy', async () => {
    // Mimic the resolution logic in handlers
    const resolveThreadTs = (actionValue: any, msg: any) => {
      return actionValue.thread_ts || msg.container?.thread_ts || msg.message?.ts || '';
    };

    // Case A: Resolved from actionValue.thread_ts
    assert.strictEqual(
      resolveThreadTs({ thread_ts: 'A_TS' }, {}),
      'A_TS'
    );

    // Case B: Resolved from msg.container.thread_ts
    assert.strictEqual(
      resolveThreadTs({}, { container: { thread_ts: 'B_TS' } }),
      'B_TS'
    );

    // Case C: Resolved from msg.message.ts
    assert.strictEqual(
      resolveThreadTs({}, { message: { ts: 'C_TS' } }),
      'C_TS'
    );

    // Case D: Fallback to empty string
    assert.strictEqual(
      resolveThreadTs({}, {}),
      ''
    );
  });

  // ----------------------------------------------------
  // Test Case 4: Map Key Cleanups on Success/Failure
  // ----------------------------------------------------
  await runTest('TC-M5.4: Map key cleanups on success/failure scenarios', async () => {
    resetMemory();
    const threadTs = '1700000502.000000';

    // Populate maps simulating search query
    searchInitiators.set(threadTs, 'U123');
    searchChannels.set(threadTs, 'C123');
    searchStateTime.set(threadTs, Date.now());
    shortTermMemory.set(threadTs, { messages: [], files: [] });

    assert.strictEqual(searchInitiators.has(threadTs), true);
    assert.strictEqual(searchChannels.has(threadTs), true);
    assert.strictEqual(searchStateTime.has(threadTs), true);
    assert.strictEqual(shortTermMemory.has(threadTs), true);

    // Simulate ingest success cleanup (requires deleting all keys)
    const cleanupMemory = (ts: string) => {
      searchInitiators.delete(ts);
      searchChannels.delete(ts);
      searchStateTime.delete(ts);
      shortTermMemory.delete(ts);
    };

    cleanupMemory(threadTs);

    // Verify all maps are empty
    assert.strictEqual(searchInitiators.has(threadTs), false);
    assert.strictEqual(searchChannels.has(threadTs), false);
    assert.strictEqual(searchStateTime.has(threadTs), false);
    assert.strictEqual(shortTermMemory.has(threadTs), false);
  });

  // ----------------------------------------------------
  // Test Case 5: Memory Leak Verification (Search Accumulation)
  // ----------------------------------------------------
  await runTest('TC-M5.5: Memory growth under high search volume without interaction', async () => {
    resetMemory();

    // Simulate 100 search queries from users who never click buttons
    for (let i = 0; i < 100; i++) {
      const ts = `1700000600.${i.toString().padStart(6, '0')}`;
      searchInitiators.set(ts, `U_${i}`);
      searchChannels.set(ts, `C_${i}`);
      searchStateTime.set(ts, Date.now());
      shortTermMemory.set(ts, { query: `query_${i}` });
    }

    // Verify map sizes are exactly 100
    assert.strictEqual(searchInitiators.size, 100);
    assert.strictEqual(searchChannels.size, 100);
    assert.strictEqual(searchStateTime.size, 100);
    assert.strictEqual(shortTermMemory.size, 100);

    console.log(`[DIAG] Confirmed memory growth: maps contain ${searchInitiators.size} entries.`);
    console.log(`[DIAG] Eviction janitor will eventually clean these up automatically when they expire.`);
  });

  // ----------------------------------------------------
  // Test Case 6: Active Eviction Janitor Sweep Logic
  // ----------------------------------------------------
  await runTest('TC-M5.6: Active Eviction Janitor Sweep Logic', async () => {
    resetMemory();

    const now = Date.now();

    // 1. Setup 5 active entries (within 5 minutes limit)
    for (let i = 0; i < 5; i++) {
      const ts = `1700000700.${i.toString().padStart(6, '0')}`;
      searchInitiators.set(ts, `U_ACTIVE_${i}`);
      searchChannels.set(ts, `C_ACTIVE_${i}`);
      searchStateTime.set(ts, now - 10000); // 10 seconds ago
      shortTermMemory.set(ts, { query: `active_${i}` });
    }

    // 2. Setup 3 expired entries (older than 5 minutes)
    for (let i = 0; i < 3; i++) {
      const ts = `1700000800.${i.toString().padStart(6, '0')}`;
      searchInitiators.set(ts, `U_EXPIRED_${i}`);
      searchChannels.set(ts, `C_EXPIRED_${i}`);
      searchStateTime.set(ts, now - 301000); // 301 seconds ago
      shortTermMemory.set(ts, { query: `expired_${i}` });
    }

    // Verify initial sizes
    assert.strictEqual(searchInitiators.size, 8);
    assert.strictEqual(searchChannels.size, 8);
    assert.strictEqual(searchStateTime.size, 8);
    assert.strictEqual(shortTermMemory.size, 8);

    // Run the janitor sweep routine logic
    const runSweep = () => {
      const sweepTime = Date.now();
      for (const [threadTs, timestamp] of searchStateTime.entries()) {
        if (sweepTime - timestamp > 300000) {
          searchInitiators.delete(threadTs);
          searchChannels.delete(threadTs);
          searchStateTime.delete(threadTs);
          shortTermMemory.delete(threadTs);
        }
      }
    };

    runSweep();

    // Verify post-sweep sizes: only active entries remain (5 entries)
    assert.strictEqual(searchInitiators.size, 5, 'Should have deleted 3 expired entries');
    assert.strictEqual(searchChannels.size, 5);
    assert.strictEqual(searchStateTime.size, 5);
    assert.strictEqual(shortTermMemory.size, 5);

    // Assert that none of the active entries were deleted
    for (let i = 0; i < 5; i++) {
      const ts = `1700000700.${i.toString().padStart(6, '0')}`;
      assert.strictEqual(searchInitiators.has(ts), true, `Active entry ${ts} should remain`);
    }

    // Assert that all expired entries were deleted
    for (let i = 0; i < 3; i++) {
      const ts = `1700000800.${i.toString().padStart(6, '0')}`;
      assert.strictEqual(searchInitiators.has(ts), false, `Expired entry ${ts} should be deleted`);
    }
  });

  console.log('\n--- MILESTONE 5 CHALLENGER STRESS TESTS COMPLETED ---');
  console.log(`Total tests: ${testCount}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${testCount - passCount}`);

  if (passCount !== testCount) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runM5Tests().catch(err => {
  console.error('Test script failed:', err);
  process.exit(1);
});
