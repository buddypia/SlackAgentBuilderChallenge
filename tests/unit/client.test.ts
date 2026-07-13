import { config } from '../../src/config';
import { getOnboardingBlocks } from '../../src/slack/blocks';
import { app } from '../../src/slack/client';

describe('Slack Chiebukuro Agent Scaffolding Tests', () => {
  describe('Configuration', () => {
    it('should load tokens from config', () => {
      expect(config.botToken).toBeDefined();
      expect(config.appToken).toBeDefined();
      expect(config.port).toBe(3000);
    });
  });

  describe('Block Kit Templates', () => {
    it('should generate valid onboarding blocks', () => {
      const blocks = getOnboardingBlocks('U12345');
      expect(Array.isArray(blocks)).toBe(true);
      expect(blocks.length).toBeGreaterThan(0);
      
      // Check that it contains onboarding blocks
      const headerBlock = blocks.find(b => b.type === 'header');
      expect(headerBlock).toBeDefined();
      if (headerBlock && 'text' in headerBlock && headerBlock.text) {
        expect((headerBlock.text as any).text).toContain('Welcome to Chiebukuro Agent');
      }

      const hasUserIdMrkdwn = blocks.some(b => {
        if (b.type === 'section' && 'text' in b && b.text?.type === 'mrkdwn') {
          return b.text.text.includes('<@U12345>');
        }
        return false;
      });
      expect(hasUserIdMrkdwn).toBe(true);
    });
  });

  describe('Bolt App Instance', () => {
    it('should create App instance with correct config', () => {
      expect(app).toBeDefined();
    });
  });

  describe('Zero-Data Copy Storage and Debounce Maps', () => {
    it('should allow setting, getting, and deleting entries from searchInitiators', () => {
      const { searchInitiators } = require('../../src/slack/client');
      const threadTs = '12345.67890';
      searchInitiators.set(threadTs, 'U12345');
      expect(searchInitiators.get(threadTs)).toBe('U12345');
      searchInitiators.delete(threadTs);
      expect(searchInitiators.get(threadTs)).toBeUndefined();
    });

    it('should allow setting, getting, and deleting entries from searchStateTime', () => {
      const { searchStateTime } = require('../../src/slack/client');
      const threadTs = '12345.67890';
      const now = Date.now();
      searchStateTime.set(threadTs, now);
      expect(searchStateTime.get(threadTs)).toBe(now);
      searchStateTime.delete(threadTs);
      expect(searchStateTime.get(threadTs)).toBeUndefined();
    });

    it('should support click locks for debounce protection', () => {
      const { clickLocks } = require('../../src/slack/client');
      const lockKey = 'U12345-save-12345.67890';
      expect(clickLocks.has(lockKey)).toBe(false);
      clickLocks.add(lockKey);
      expect(clickLocks.has(lockKey)).toBe(true);
      clickLocks.delete(lockKey);
      expect(clickLocks.has(lockKey)).toBe(false);
    });
  });
});
