describe('Active Eviction Janitor Unit Test', () => {
  let searchInitiators: any;
  let searchChannels: any;
  let searchStateTime: any;
  let shortTermMemory: any;

  beforeEach(() => {
    jest.useFakeTimers();
    // Import using require inside the test block after useFakeTimers is active
    const client = require('../../src/slack/client');
    searchInitiators = client.searchInitiators;
    searchChannels = client.searchChannels;
    searchStateTime = client.searchStateTime;
    shortTermMemory = client.shortTermMemory;

    searchInitiators.clear();
    searchChannels.clear();
    searchStateTime.clear();
    shortTermMemory.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.resetModules(); // reset the imported modules cache
  });

  it('should evict expired entries and keep active entries', () => {
    const activeTs = '1700000001.000000';
    const expiredTs = '1700000002.000000';
    const now = Date.now();

    // 1. Populate maps
    // Active entry (timestamp = now)
    searchInitiators.set(activeTs, 'U_ACTIVE');
    searchChannels.set(activeTs, 'C_ACTIVE');
    searchStateTime.set(activeTs, now);
    shortTermMemory.set(activeTs, { msg: 'active' });

    // Expired entry (timestamp = now - 301,000 ms, which is > 5 minutes)
    searchInitiators.set(expiredTs, 'U_EXPIRED');
    searchChannels.set(expiredTs, 'C_EXPIRED');
    searchStateTime.set(expiredTs, now - 301000);
    shortTermMemory.set(expiredTs, { msg: 'expired' });

    // Verify initially both exist
    expect(searchStateTime.has(activeTs)).toBe(true);
    expect(searchStateTime.has(expiredTs)).toBe(true);

    // 2. Advance timers by 60 seconds (janitor runs every 60s)
    jest.advanceTimersByTime(60000);

    // 3. Verify expired entry has been evicted
    expect(searchInitiators.has(expiredTs)).toBe(false);
    expect(searchChannels.has(expiredTs)).toBe(false);
    expect(searchStateTime.has(expiredTs)).toBe(false);
    expect(shortTermMemory.has(expiredTs)).toBe(false);

    // Verify active entry is still present
    expect(searchInitiators.has(activeTs)).toBe(true);
    expect(searchChannels.has(activeTs)).toBe(true);
    expect(searchStateTime.has(activeTs)).toBe(true);
    expect(shortTermMemory.has(activeTs)).toBe(true);
  });
});
