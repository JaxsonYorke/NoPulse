import { readLastSignedInAt } from '../db/sessionLog';
import { runSessionCheck } from './sessionCheckRepository';
import { readSessionTest, runSessionTestTick, startSessionTest } from './sessionTestRepository';

// A tiny in-memory stand-in for the key-value store, so no phone is needed.
const store: Record<string, string> = {};
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => store[key] ?? null,
    setItemSync: (key: string, value: string) => {
      store[key] = value;
    },
    removeItemSync: (key: string) => {
      delete store[key];
    },
  },
}));
jest.mock('../db/sessionLog', () => ({ readLastSignedInAt: jest.fn() }));
jest.mock('./sessionCheckRepository', () => ({ runSessionCheck: jest.fn() }));

const minute = 60000;
const check = runSessionCheck as jest.Mock;
const lastSignedIn = readLastSignedInAt as jest.Mock;

beforeEach(() => {
  Object.keys(store).forEach((key) => delete store[key]);
  check.mockReset();
  lastSignedIn.mockReset();
  jest.useFakeTimers().setSystemTime(new Date('2026-12-14T12:00:00Z'));
});
afterEach(() => jest.useRealTimers());

describe('idle test', () => {
  it('does not start unless the baseline check says signed in', async () => {
    check.mockResolvedValue('signedOut');
    expect(await startSessionTest('idle')).toBe(false);
    expect(check).toHaveBeenCalledWith('probe', { autoRefresh: false });
    expect(readSessionTest()).toBeNull();
  });

  it('stays quiet until the wanted gap has passed, then moves to the next gap', async () => {
    check.mockResolvedValue('signedIn');
    await startSessionTest('idle');
    check.mockClear();
    lastSignedIn.mockResolvedValue(Date.now());

    jest.advanceTimersByTime(10 * minute);
    await runSessionTestTick();
    expect(check).not.toHaveBeenCalled();

    jest.advanceTimersByTime(6 * minute);
    await runSessionTestTick();
    expect(check).toHaveBeenCalledWith('probe', { autoRefresh: false });
    expect(readSessionTest()?.gapIndex).toBe(1);
  });

  it('records the gap that ended the session and stops', async () => {
    check.mockResolvedValue('signedIn');
    await startSessionTest('idle');
    lastSignedIn.mockResolvedValue(Date.now());
    jest.advanceTimersByTime(16 * minute);
    await runSessionTestTick(); // survives 15, now waits for 30

    lastSignedIn.mockResolvedValue(Date.now() - 31 * minute);
    check.mockResolvedValue('signedOut');
    await runSessionTestTick();
    const test = readSessionTest();
    expect(test?.finishedAt).toBeDefined();
    expect(test?.outcome).toContain('still signed in after 15 minutes');
    expect(test?.outcome).toContain('ended by 31 minutes');
  });

  it('ignores an offline answer and tries again at the next tick', async () => {
    check.mockResolvedValue('signedIn');
    await startSessionTest('idle');
    lastSignedIn.mockResolvedValue(Date.now() - 20 * minute);
    check.mockResolvedValue('offline');
    await runSessionTestTick();
    expect(readSessionTest()?.gapIndex).toBe(0);
    expect(readSessionTest()?.finishedAt).toBeUndefined();
  });
});

describe('keep-alive test', () => {
  it('asks on every tick and records how long the session lasted when it ends', async () => {
    check.mockResolvedValue('signedIn');
    await startSessionTest('keepAlive');
    jest.advanceTimersByTime(15 * minute);
    await runSessionTestTick();
    expect(readSessionTest()?.finishedAt).toBeUndefined();

    jest.advanceTimersByTime(120 * minute);
    check.mockResolvedValue('signedOut');
    await runSessionTestTick();
    expect(readSessionTest()?.outcome).toContain('135 minutes');
  });
});
