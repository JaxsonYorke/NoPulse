import Storage from 'expo-sqlite/kv-store';

import { getRequestQueueSettings, updateRequestQueueSettings } from '../api/requestQueueSettings';
import { setRequestQueueSettings } from './useRequestQueueSettings';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: jest.fn(() => null),
    setItemSync: jest.fn(),
    removeItemSync: jest.fn(),
  },
}));

describe('setRequestQueueSettings', () => {
  beforeEach(() => {
    jest.mocked(Storage.getItemSync).mockReturnValue(null);
    jest.mocked(Storage.setItemSync).mockClear();
    updateRequestQueueSettings({ minGapMs: 250, maxConcurrent: 2 });
  });

  it('persists and immediately applies safe queue settings', () => {
    setRequestQueueSettings({ minGapMs: 1375, maxConcurrent: 1 });

    expect(Storage.setItemSync).toHaveBeenNthCalledWith(1, 'brightspaceRequestMinGapMs', '1375');
    expect(Storage.setItemSync).toHaveBeenNthCalledWith(2, 'brightspaceRequestMaxConcurrent', '1');
    expect(getRequestQueueSettings()).toEqual({ minGapMs: 1375, maxConcurrent: 1 });
  });

  it('rejects request rates more aggressive than the supported bounds', () => {
    expect(() => setRequestQueueSettings({ minGapMs: 0 })).toThrow(RangeError);
    expect(() => setRequestQueueSettings({ maxConcurrent: 100 })).toThrow(RangeError);
    expect(Storage.setItemSync).not.toHaveBeenCalled();
    expect(getRequestQueueSettings()).toEqual({ minGapMs: 250, maxConcurrent: 2 });
  });
});
