import test from 'node:test';
import assert from 'node:assert';
import {
  sendSlackEvent,
  sendSlackInteractive,
  waitForRequest,
  clearSlackRequests,
  setMockBehavior,
  clearMockBehavior
} from './helper';

test('Tier 4: Real-World Application Scenarios', async (t) => {
  
  t.beforeEach(async () => {
    await clearSlackRequests();
    clearMockBehavior();
  });

  await t.test('TC-4.20: Onboarding to Search Journey', async () => {
    // 1. App mention onboarding
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> hello',
      user: 'U_TESTER_1',
      channel: 'C_JOURNEY_1',
      ts: '1700000400.000000'
    });
    const onboard = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_JOURNEY_1');
    assert.ok(onboard.body.text.includes('Welcome to Chiebukuro Agent'));

    // 2. Search query
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Jason Q3 report targets action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_JOURNEY_1',
      ts: '1700000401.000000'
    });
    const search = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_JOURNEY_1' && r.body.text.includes('Here is your search results summary'));
    assert.ok(search);
  });

  await t.test('TC-4.21: Knowledge Distillation Journey', async () => {
    // 1. Initial search
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Project status report action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_JOURNEY_2',
      ts: '1700000402.000000'
    });
    await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_JOURNEY_2');

    // 2. Save to Wiki click
    await sendSlackInteractive({
      type: 'block_actions',
      user: { id: 'U_TESTER_1' },
      container: { type: 'message', message_ts: '1700000402.000000', channel_id: 'C_JOURNEY_2' },
      actions: [
        {
          action_id: 'save_to_wiki',
          value: JSON.stringify({ url: 'http://mock-url', thread_ts: '1700000402.000000', isExpired: false })
        }
      ]
    });

    const successMsg = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_JOURNEY_2' && r.body.text.includes('Wiki page compiled successfully'));
    assert.ok(successMsg);
  });

  await t.test('TC-4.22: Graph Expansion Journey', async () => {
    // 1. Query showing context
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> missing owner node action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_JOURNEY_3',
      ts: '1700000403.000000'
    });
    await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_JOURNEY_3');

    // 2. Ingest approved by clicking Ingest to Graph
    await sendSlackInteractive({
      type: 'block_actions',
      user: { id: 'U_TESTER_1' },
      container: { type: 'message', message_ts: '1700000403.000000', channel_id: 'C_JOURNEY_3' },
      actions: [
        {
          action_id: 'ingest_to_graph',
          value: JSON.stringify({ text: 'missing owner node details', thread_ts: '1700000403.000000' })
        }
      ]
    });

    const successMsg = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_JOURNEY_3' && r.body.text.includes('Ingested to graph database successfully'));
    assert.ok(successMsg);
  });

  await t.test('TC-4.23: Privacy-Focused Workspace Journey', async () => {
    // In private channel C_CONNECT_PRIVATE, search context limits scope
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Private info action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_CONNECT_PRIVATE',
      ts: '1700000404.000000'
    });

    const msg = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_CONNECT_PRIVATE');
    assert.ok(msg);
    // The agent specifies channel scope in assistant.search.context API call
    const searchReq = await waitForRequest((r) => r.path === '/api/assistant.search.context');
    assert.strictEqual(searchReq.body.channel_scope, 'C_CONNECT_PRIVATE');
  });

  await t.test('TC-4.24: Rate-Limit & Retry Resilience Journey', async () => {
    // Uses rate limit action token
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Spammy query action_token=rate-limit-token',
      user: 'U_TESTER_1',
      channel: 'C_JOURNEY_5',
      ts: '1700000405.000000'
    });

    // Renders the Thinking and retrying message first
    const retryMsg = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_JOURNEY_5' && r.body.text.includes('Rate limit hit'));
    assert.ok(retryMsg);

    // Followed by successful retry response summary
    const successMsg = await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_JOURNEY_5' && r.body.text.includes('Here is your search results summary'));
    assert.ok(successMsg);
  });
});
