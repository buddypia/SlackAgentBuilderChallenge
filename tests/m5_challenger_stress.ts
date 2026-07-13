import assert from 'assert';
import {
  searchInitiators,
  searchChannels,
  searchStateTime,
  shortTermMemory,
  clickLocks,
  registerSlackListeners,
  app,
  mcpClient
} from '../src/slack/client';

// Simple mock function creator
function mockFn(implementation?: (...args: any[]) => any) {
  const fn = Object.assign(
    (...args: any[]) => {
      fn.calls.push(args);
      if (implementation) return implementation(...args);
    },
    {
      calls: [] as any[][],
      mockClear() {
        this.calls = [];
      },
      mockImplementation(newImpl: (...args: any[]) => any) {
        implementation = newImpl;
      },
      mockResolvedValue(value: any) {
        implementation = () => Promise.resolve(value);
      },
      mockRejectedValue(error: any) {
        implementation = () => Promise.reject(error);
      }
    }
  );
  return fn;
}

// Helper to wait
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function runChallengerTests() {
  console.log('--- STARTING MILESTONE 5 CHALLENGER STRESS & VALIDATION TESTS ---');

  let testCount = 0;
  let passCount = 0;

  const testCase = async (name: string, fn: () => Promise<void>) => {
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

  // Mock Bolt Client/App interactions
  const mockPostEphemeral = mockFn();
  const mockPostMessage = mockFn();
  const mockAck = mockFn();

  const mockClient = {
    chat: {
      postEphemeral: mockPostEphemeral,
      postMessage: mockPostMessage,
    }
  };

  const mockLogger = {
    error: () => {}, // Suppress expected errors from cluttering the test logs
    info: () => {},
    debug: () => {},
    warn: () => {},
  };

  // Extract handlers from Bolt App
  const actionHandlers: Record<string, (args: any) => Promise<void>> = {};
  const originalAppAction = app.action.bind(app);
  
  app.action = function(actionId: any, handler: any) {
    actionHandlers[actionId as string] = handler;
    return app;
  } as any;

  // Save the original callTool
  const originalCallTool = mcpClient.callTool;

  // Call registerSlackListeners to populate our handlers spy
  await registerSlackListeners();

  const saveToWikiHandler = actionHandlers['save_to_wiki'];
  const ingestToGraphHandler = actionHandlers['ingest_to_graph'];

  // Cleanup maps before each test
  const resetState = () => {
    searchInitiators.clear();
    searchChannels.clear();
    searchStateTime.clear();
    shortTermMemory.clear();
    clickLocks.clear();
    mockPostEphemeral.mockClear();
    mockPostMessage.mockClear();
    mockAck.mockClear();
    mcpClient.callTool = originalCallTool;
  };

  // ----------------------------------------------------
  // Test Case 1: Debounce Protection on save_to_wiki
  // ----------------------------------------------------
  await testCase('TC-M5.1: Debounce protection on save_to_wiki concurrent clicks', async () => {
    resetState();
    const threadTs = '1700000001.000000';
    searchInitiators.set(threadTs, 'U_TESTER_1');
    searchStateTime.set(threadTs, Date.now());

    const body = {
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_TEST' },
      actions: [{ action_id: 'save_to_wiki', value: JSON.stringify({ url: 'http://mock-url', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    };

    // Send two clicks concurrently
    const p1 = saveToWikiHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });
    const p2 = saveToWikiHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });

    await Promise.all([p1, p2]);

    assert.strictEqual(mockAck.calls.length, 2, 'Both clicks should be acked');
    await wait(200);
    assert.strictEqual(mockPostMessage.calls.length, 1, 'Only 1 postMessage should be triggered due to debounce');
  });

  // ----------------------------------------------------
  // Test Case 2: Debounce Protection on ingest_to_graph
  // ----------------------------------------------------
  await testCase('TC-M5.2: Debounce protection on ingest_to_graph concurrent clicks', async () => {
    resetState();
    const threadTs = '1700000002.000000';
    searchInitiators.set(threadTs, 'U_TESTER_1');
    searchStateTime.set(threadTs, Date.now());

    const body = {
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_TEST' },
      actions: [{ action_id: 'ingest_to_graph', value: JSON.stringify({ text: 'some text', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    };

    // Mock MCP Client callTool to resolve
    mcpClient.callTool = mockFn(async () => {
      return { content: [{ type: 'text', text: 'success' }] };
    }) as any;

    // Send two clicks concurrently
    const p1 = ingestToGraphHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });
    const p2 = ingestToGraphHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });

    await Promise.all([p1, p2]);

    await wait(200);
    assert.strictEqual(mockPostMessage.calls.length, 1, 'Only 1 postMessage should be triggered due to debounce');
  });

  // ----------------------------------------------------
  // Test Case 3: Debounce Expiration
  // ----------------------------------------------------
  await testCase('TC-M5.3: Debounce lock is cleared after 500ms', async () => {
    resetState();
    const threadTs = '1700000003.000000';
    searchInitiators.set(threadTs, 'U_TESTER_1');
    searchStateTime.set(threadTs, Date.now());

    const body = {
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_TEST' },
      actions: [{ action_id: 'ingest_to_graph', value: JSON.stringify({ text: 'some text', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    };

    // Mock MCP Client callTool to resolve
    mcpClient.callTool = mockFn(async () => {
      return { content: [{ type: 'text', text: 'success' }] };
    }) as any;

    // First click
    await ingestToGraphHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });
    assert.strictEqual(mockPostMessage.calls.length, 1);

    // Click again immediately - should be debounced (no new messages)
    await ingestToGraphHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });
    assert.strictEqual(mockPostMessage.calls.length, 1, 'Second click should be debounced');

    // Wait 600ms for lock to clear
    await wait(600);

    // Re-populate state maps because the first click success cleaned them up
    searchInitiators.set(threadTs, 'U_TESTER_1');
    searchStateTime.set(threadTs, Date.now());

    // Click again - should execute since 500ms lock expired
    await ingestToGraphHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });
    assert.strictEqual(mockPostMessage.calls.length, 2, 'Third click should execute after lock expiration');
  });

  // ----------------------------------------------------
  // Test Case 4: Session TTL Expiration (Time > 5 min)
  // ----------------------------------------------------
  await testCase('TC-M5.4: Session expires after 5 minutes (TTL check)', async () => {
    resetState();
    const threadTs = '1700000004.000000';
    searchInitiators.set(threadTs, 'U_TESTER_1');
    
    // Set timestamp to 6 minutes ago
    searchStateTime.set(threadTs, Date.now() - 360000);

    const body = {
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_TEST' },
      actions: [{ action_id: 'save_to_wiki', value: JSON.stringify({ url: 'http://mock-url', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    };

    await saveToWikiHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });

    // Should post ephemeral error
    assert.strictEqual(mockPostEphemeral.calls.length, 1, 'Should post ephemeral error for expired state');
    assert.ok(mockPostEphemeral.calls[0][0].text.includes('expired state data'));
  });

  // ----------------------------------------------------
  // Test Case 5: Session TTL Expiration (isExpired flag)
  // ----------------------------------------------------
  await testCase('TC-M5.5: Session does NOT expire via isExpired flag in action payload (removed client trust)', async () => {
    resetState();
    const threadTs = '1700000005.000000';
    searchInitiators.set(threadTs, 'U_TESTER_1');
    searchStateTime.set(threadTs, Date.now()); // active session

    const body = {
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_TEST' },
      actions: [{ action_id: 'save_to_wiki', value: JSON.stringify({ url: 'http://mock-url', thread_ts: threadTs, isExpired: true }) }],
      container: { thread_ts: threadTs }
    };

    // Mock wiki CLI path to succeed
    const originalCliPath = process.env.WIKI_CLI_PATH;
    process.env.WIKI_CLI_PATH = './tests/e2e/mocks/wiki-cli.ts'; // point to mock/valid cli path

    try {
      await saveToWikiHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });
    } finally {
      process.env.WIKI_CLI_PATH = originalCliPath;
    }

    assert.strictEqual(mockPostEphemeral.calls.length, 0, 'Should not post ephemeral error for isExpired flag since client trust is removed');
    assert.strictEqual(mockPostMessage.calls.length, 1, 'Should successfully complete action because server state is active');
  });

  // ----------------------------------------------------
  // Test Case 6: Map Cleanups on Ingest to Graph Success
  // ----------------------------------------------------
  await testCase('TC-M5.6: Map key cleanups on ingest_to_graph success', async () => {
    resetState();
    const threadTs = '1700000006.000000';
    searchInitiators.set(threadTs, 'U_TESTER_1');
    searchChannels.set(threadTs, 'C_TEST');
    searchStateTime.set(threadTs, Date.now());
    shortTermMemory.set(threadTs, { messages: [] });

    const body = {
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_TEST' },
      actions: [{ action_id: 'ingest_to_graph', value: JSON.stringify({ text: 'some text', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    };

    mcpClient.callTool = mockFn(async () => {
      return { content: [{ type: 'text', text: 'success' }] };
    }) as any;

    await ingestToGraphHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });

    // Maps should be cleaned up
    assert.strictEqual(searchInitiators.has(threadTs), false, 'searchInitiators should be cleared');
    assert.strictEqual(searchChannels.has(threadTs), false, 'searchChannels should be cleared');
    assert.strictEqual(searchStateTime.has(threadTs), false, 'searchStateTime should be cleared');
    assert.strictEqual(shortTermMemory.has(threadTs), false, 'shortTermMemory should be cleared');
  });

  // ----------------------------------------------------
  // Test Case 7: Map Cleanups on Ingest to Graph Failure
  // ----------------------------------------------------
  await testCase('TC-M5.7: Map key cleanups on ingest_to_graph failure', async () => {
    resetState();
    const threadTs = '1700000007.000000';
    searchInitiators.set(threadTs, 'U_TESTER_1');
    searchChannels.set(threadTs, 'C_TEST');
    searchStateTime.set(threadTs, Date.now());
    shortTermMemory.set(threadTs, { messages: [] });

    const body = {
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_TEST' },
      actions: [{ action_id: 'ingest_to_graph', value: JSON.stringify({ text: 'some text', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    };

    mcpClient.callTool = mockFn(async () => {
      throw new Error('Graph ingest failed');
    }) as any;

    await ingestToGraphHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });

    // Maps should be cleaned up even on failure
    assert.strictEqual(searchInitiators.has(threadTs), false, 'searchInitiators should be cleared');
    assert.strictEqual(searchChannels.has(threadTs), false, 'searchChannels should be cleared');
    assert.strictEqual(searchStateTime.has(threadTs), false, 'searchStateTime should be cleared');
    assert.strictEqual(shortTermMemory.has(threadTs), false, 'shortTermMemory should be cleared');
  });

  // ----------------------------------------------------
  // Test Case 8: Map Cleanups on Save to Wiki Failure
  // ----------------------------------------------------
  await testCase('TC-M5.8: Map key cleanups on save_to_wiki failure', async () => {
    resetState();
    const threadTs = '1700000008.000000';
    searchInitiators.set(threadTs, 'U_TESTER_1');
    searchChannels.set(threadTs, 'C_TEST');
    searchStateTime.set(threadTs, Date.now());
    shortTermMemory.set(threadTs, { messages: [] });

    const body = {
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_TEST' },
      actions: [{ action_id: 'save_to_wiki', value: JSON.stringify({ url: 'http://mock-url', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    };

    // Set invalid CLI path to force runWikiCli to fail
    const originalCliPath = process.env.WIKI_CLI_PATH;
    process.env.WIKI_CLI_PATH = './nonexistent-cli';

    try {
      await saveToWikiHandler({ body, ack: mockAck, client: mockClient, logger: mockLogger });
    } finally {
      process.env.WIKI_CLI_PATH = originalCliPath;
    }

    // Maps should be cleaned up on failure
    assert.strictEqual(searchInitiators.has(threadTs), false, 'searchInitiators should be cleared on failure');
    assert.strictEqual(searchChannels.has(threadTs), false, 'searchChannels should be cleared on failure');
    assert.strictEqual(searchStateTime.has(threadTs), false, 'searchStateTime should be cleared on failure');
    assert.strictEqual(shortTermMemory.has(threadTs), false, 'shortTermMemory should be cleared on failure');
  });

  // Restore modified properties
  app.action = originalAppAction;
  mcpClient.callTool = originalCallTool;

  console.log(`\n--- MILESTONE 5 CHALLENGER STRESS & VALIDATION TESTS COMPLETED ---`);
  console.log(`Total tests: ${testCount}`);
  console.log(`Passed: ${passCount}`);
  console.log(`Failed: ${testCount - passCount}`);

  if (passCount !== testCount) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runChallengerTests().catch((err) => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
