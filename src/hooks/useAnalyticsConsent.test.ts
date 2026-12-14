import { readSetting, writeSetting } from '../db/settings';
import {
  clearAnalyticsConsent,
  hasAnalyticsConsent,
  loadAnalyticsConsent,
  setAnalyticsConsent,
} from './useAnalyticsConsent';

// A factory, so the real file (and expo-sqlite behind it) is never loaded.
jest.mock('../db/settings', () => ({ readSetting: jest.fn(), writeSetting: jest.fn() }));

const mockedRead = readSetting as jest.MockedFunction<typeof readSetting>;
const mockedWrite = writeSetting as jest.MockedFunction<typeof writeSetting>;

describe('analytics consent', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    clearAnalyticsConsent();
  });

  it('is off before anyone has answered, and with nobody signed in', async () => {
    expect(hasAnalyticsConsent()).toBe(false);
    mockedRead.mockResolvedValue(null);
    await loadAnalyticsConsent();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it("loads the signed-in person's saved answer", async () => {
    mockedRead.mockResolvedValue('on');
    await loadAnalyticsConsent();
    expect(hasAnalyticsConsent()).toBe(true);
  });

  it('turns off at once when switched off, and saves the answer', async () => {
    mockedWrite.mockResolvedValue();
    await setAnalyticsConsent(true);
    expect(hasAnalyticsConsent()).toBe(true);
    const saving = setAnalyticsConsent(false);
    expect(hasAnalyticsConsent()).toBe(false);
    await saving;
    expect(mockedWrite).toHaveBeenLastCalledWith('analyticsConsent', 'off');
  });

  it('forgets the answer on sign-out, so the next person starts with off', async () => {
    mockedRead.mockResolvedValue('on');
    await loadAnalyticsConsent();
    clearAnalyticsConsent();
    expect(hasAnalyticsConsent()).toBe(false);
  });

  it('chooses off, not on, if the database cannot be read', async () => {
    mockedRead.mockRejectedValue(new Error('no database'));
    await loadAnalyticsConsent();
    expect(hasAnalyticsConsent()).toBe(false);
  });
});
