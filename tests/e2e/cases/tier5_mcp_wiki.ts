import test from 'node:test';
import assert from 'node:assert';
import fs from 'fs';
import path from 'path';
import {
  sendSlackEvent,
  sendSlackInteractive,
  waitForRequest,
  clearSlackRequests,
  getSlackRequests,
  setMockBehavior,
  clearMockBehavior,
  wait
} from './helper';
import { runWikiCli } from '../../../src/wiki/cli';

const wikiDir = process.env.WIKI_TEMP_DIR || './wiki';

test('Tier 5: Adversarial MCP & Wiki Integration Cases', async (t) => {
  
  t.beforeEach(async () => {
    await clearSlackRequests();
    clearMockBehavior();
  });

  await t.test('TC-5.20: MCP persistent initialization/handshake hang (timeout recovery)', async () => {
    // 1. Trigger MCP crash first to force the agent client to restart the process
    setMockBehavior({ mcp: 'crash' });

    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Query to trigger crash action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_ADVERSARIAL_1',
      ts: '1700000500.000000'
    });

    // Wait for the agent to post the message and trigger the crash
    await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_ADVERSARIAL_1');

    // 2. Immediately set mock behavior to handshake_hang, so the restart attempt hangs
    setMockBehavior({ mcp: 'handshake_hang' });

    // Wait a brief period for the restart attempt to trigger and spawn the mock server under handshake_hang
    await wait(2500);

    // 3. Send a new query. The client should reject immediately because the connection is not initialized
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Query during handshake hang action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_ADVERSARIAL_1',
      ts: '1700000501.000000'
    });

    // The agent should degrade gracefully and fallback to displaying the results without graph details
    const msg = await waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && 
             r.body.channel === 'C_ADVERSARIAL_1' && 
             r.body.text && 
             r.body.text.includes('Warning: ContextGraph query timeout/error')
    );
    assert.ok(msg);
  });

  await t.test('TC-5.21: MCP server missing content in tool call response', async () => {
    setMockBehavior({ mcp: 'missing_content' });

    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Query with missing content action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_ADVERSARIAL_2',
      ts: '1700000502.000000'
    });

    // The agent should capture the TypeError gracefully and fall back
    const msg = await waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && 
             r.body.channel === 'C_ADVERSARIAL_2' && 
             r.body.text && 
             r.body.text.includes('Warning: ContextGraph query timeout/error')
    );
    assert.ok(msg);
  });

  await t.test('TC-5.22: LLM Wiki CLI invalid/corrupt compiled file contents validation gap', async () => {
    const threadTs = '1700000503.000000';
    setMockBehavior({ wiki: 'corrupt_markdown_file' });

    // Clear previous compiled file if any
    const sourcesDir = path.join(wikiDir, 'sources');
    const expectedFile = path.join(sourcesDir, 'http___localhost_3002_files_corrupt_planning_pdf.md');
    if (fs.existsSync(expectedFile)) {
      fs.unlinkSync(expectedFile);
    }

    // 1. Initial search
    await sendSlackEvent({
      type: 'app_mention',
      text: '<@U12345> Query for corrupt wiki action_token=token-123',
      user: 'U_TESTER_1',
      channel: 'C_ADVERSARIAL_3',
      ts: threadTs
    });
    await waitForRequest((r) => r.path === '/api/chat.postMessage' && r.body.channel === 'C_ADVERSARIAL_3');

    // 2. Click Save to Wiki
    await sendSlackInteractive({
      type: 'block_actions',
      user: { id: 'U_TESTER_1' },
      channel: { id: 'C_ADVERSARIAL_3' },
      actions: [
        {
          action_id: 'save_to_wiki',
          value: JSON.stringify({
            url: 'http://localhost:3002/files/corrupt_planning.pdf',
            thread_ts: threadTs
          })
        }
      ],
      container: { thread_ts: threadTs }
    });

    // 3. Verify agent reports failure (this validates the file integrity check!)
    const failureMsg = await waitForRequest(
      (r) => r.path === '/api/chat.postMessage' && 
             r.body.channel === 'C_ADVERSARIAL_3' && 
             r.body.text && 
             r.body.text.includes('Save to Wiki failed')
    );
    assert.ok(failureMsg);

    // 4. Verify file content is indeed corrupt binary data
    assert.ok(fs.existsSync(expectedFile));
    const content = fs.readFileSync(expectedFile, 'utf8');
    assert.ok(content.includes('INVALID_NO_MARKDOWN_CORRUPT_DATA'));
  });

  await t.test('TC-5.23: LLM Wiki CLI invalid command path execution failure', async () => {
    // Save original path
    const originalPath = process.env.WIKI_CLI_PATH;
    
    // Set to invalid non-existent path
    process.env.WIKI_CLI_PATH = '/usr/bin/nonexistent_chiebukuro_wiki_path';

    try {
      await runWikiCli('save', 'http://localhost:3002/files/test.pdf');
      assert.fail('Should have rejected with spawn error');
    } catch (error: any) {
      // The function should reject with ENOENT or similar spawn error
      assert.ok(error.message.includes('ENOENT') || error.code === 'ENOENT');
    } finally {
      // Restore path
      process.env.WIKI_CLI_PATH = originalPath;
    }
  });

});
