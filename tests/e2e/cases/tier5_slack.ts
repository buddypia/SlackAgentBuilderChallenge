import test from 'node:test';
import assert from 'node:assert';
import {
  sendSlackEvent,
  sendSlackInteractive,
  waitForRequest,
  clearSlackRequests,
  getSlackRequests,
  setMockBehavior,
  clearMockBehavior,
  disconnectSlackClients,
  wait
} from './helper';

test('Tier 5: Slack Adversarial & HITL Resilience Cases', async (t) => {

  t.beforeEach(async () => {
    await clearSlackRequests();
    clearMockBehavior();
  });

  await t.test('TC-5.16: Socket Connection drop and re-establishment', async () => {
    // 1. Send an onboarding event and check it works
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> hello',
      user: 'U_TESTER_1',
      channel: 'C_CONN_DROP',
      ts: '1700000201.000000'
    });
    const msg1 = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_CONN_DROP');
    assert.ok(msg1.body.text.includes('Welcome to Chiebukuro Agent'));

    // 2. Drop the connection
    await disconnectSlackClients();

    // 3. Wait for the Bolt app to reconnect (e.g. 3000ms)
    await wait(3000);

    // 4. Send another event and check that it is processed successfully
    await clearSlackRequests();
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> hello',
      user: 'U_TESTER_1',
      channel: 'C_CONN_DROP_POST',
      ts: '1700000202.000000'
    });
    const msg2 = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_CONN_DROP_POST');
    assert.ok(msg2.body.text.includes('Welcome to Chiebukuro Agent'));
  });

  await t.test('TC-5.17: Block Kit rendering limit validation (button value size)', async () => {
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Query large context action_token=large-rts-token',
      user: 'U_TESTER_1',
      channel: 'C_LARGE_VALUE',
      ts: '1700000203.000000'
    });
    // Use r.body.blocks filter to skip any warning/timeout messages without blocks
    const msg = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_LARGE_VALUE' && r.body.blocks);
    assert.ok(msg);

    // Find the ingest_to_graph action button
    const actionsBlock = msg.body.blocks.find((b: any) => b.type === 'actions');
    assert.ok(actionsBlock);
    const ingestButton = actionsBlock.elements.find((el: any) => el.action_id === 'ingest_to_graph');
    assert.ok(ingestButton);

    // We verify the fix: the button's value length is dynamically truncated to be safely under 2000 characters
    assert.ok(ingestButton.value.length <= 2000, `Fix Check: Button value length (${ingestButton.value.length}) exceeded 2000 character limit!`);
  });

  await t.test('TC-5.18: Concurrent button clicks with slow background execution (debounce window leak)', async () => {
    const threadTs = '1700000204.000000';
    setMockBehavior({ wiki: 'timeout' }); // CLI hangs, runs up to 2000ms timeout

    // Establish U_TESTER_1 as search initiator
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Query context action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_CONC_LOCK',
      ts: threadTs
    });
    await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_CONC_LOCK' && r.body.blocks);

    // Send first click
    await sendSlackInteractive({
      type: 'block_actions',
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_CONC_LOCK' },
      actions: [{ action_id: 'save_to_wiki', value: JSON.stringify({ url: 'http://localhost:3002/files/q3_planning.pdf', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    });

    // Wait 600ms (beyond the 500ms debounce protection window)
    await wait(600);

    // Send second click while the first CLI call is still hanging/running
    await sendSlackInteractive({
      type: 'block_actions',
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_CONC_LOCK' },
      actions: [{ action_id: 'save_to_wiki', value: JSON.stringify({ url: 'http://localhost:3002/files/q3_planning.pdf', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    });

    // Wait for the timeouts to occur and clean up behaviors
    await wait(2500);

    // Let's count how many Save to Wiki responses we got. Since the lock is dynamic, we should only have 1 execution/failure message.
    const requests = await getSlackRequests();
    const wikiResponses = requests.filter(r => r.path === '/api/chat.postMessage' && r.body.channel === 'C_CONC_LOCK' && r.body.text && r.body.text.includes('Save to Wiki failed'));

    // Debounce window fix validation: we expect only 1 execution message because the lock only releases
    // after the first run is completely finished.
    assert.strictEqual(wikiResponses.length, 1, `Debounce window fix: Expected 1 execution message, got ${wikiResponses.length}.`);
  });

  await t.test('TC-5.19: Malformed interactive payload (missing user object)', async () => {
    const threadTs = '1700000205.000000';
    await sendSlackInteractive({
      type: 'block_actions',
      // user object is missing!
      channel: { id: 'C_MALFORMED_INTERACTIVE' },
      actions: [{ action_id: 'save_to_wiki', value: JSON.stringify({ url: 'http://localhost:3002/files/q3_planning.pdf', thread_ts: threadTs }) }],
      container: { thread_ts: threadTs }
    });

    // Check that agent did not crash by sending a follow-up app mention onboarding query
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> hello',
      user: 'U_TESTER_1',
      channel: 'C_MALFORMED_INTERACTIVE',
      ts: '1700000206.000000'
    });
    const msg = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_MALFORMED_INTERACTIVE');
    assert.ok(msg.body.text.includes('Welcome to Chiebukuro Agent'));
  });

  await t.test('TC-5.20: Rate limiting (429 status code) on chat.postMessage', async () => {
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> hello',
      user: 'U_TESTER_1',
      channel: 'C_RATE_LIMIT_MSG', // Will trigger 429 on postMessage
      ts: '1700000207.000000'
    });

    // Give some time for request to complete and see if process remains alive
    await wait(1000);

    // Send a normal query on a different channel to check if agent is still alive
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> hello',
      user: 'U_TESTER_1',
      channel: 'C_POST_RATE_LIMIT_ALIVE',
      ts: '1700000208.000000'
    });
    const msg = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_POST_RATE_LIMIT_ALIVE');
    assert.ok(msg.body.text.includes('Welcome to Chiebukuro Agent'));
  });
});
