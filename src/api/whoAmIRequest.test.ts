import { requestWhoAmI } from './whoAmIRequest';
import { silentBackgroundSamlRefresh } from './backgroundLogin';

jest.mock('../db/database', () => ({
  getCurrentUserId: jest.fn(() => '1'),
  setCurrentUser: jest.fn(async () => {}),
  getDatabase: jest.fn(async () => ({
    runAsync: jest.fn(async () => ({ changes: 1, lastInsertRowId: 1 })),
    execAsync: jest.fn(async () => {}),
    getFirstAsync: jest.fn(async () => null),
    getAllAsync: jest.fn(async () => []),
    withTransactionAsync: jest.fn(async (fn: () => Promise<void>) => fn()),
  })),
}));

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: jest.fn(() => ({
    execSync: jest.fn(),
    runSync: jest.fn(),
    getFirstSync: jest.fn(),
    getAllSync: jest.fn(),
  })),
  openDatabaseAsync: jest.fn(),
}));
jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: jest.fn(),
    setItemSync: jest.fn(),
    removeItemSync: jest.fn(),
  },
}));
jest.mock('./backgroundLogin', () => ({
  silentBackgroundSamlRefresh: jest.fn(),
}));
jest.mock('./requestDebugLogger', () => ({
  fetchWithRequestLogging: (_label: string, _method: string, send: () => Promise<Response>) => send(),
}));


const mockedSilentBackgroundSamlRefresh = jest.mocked(silentBackgroundSamlRefresh);

function answerWith(...responses: { status: number; body: string }[]) {
  globalThis.fetch = jest.fn().mockImplementation(async () => {
    const response = responses.shift();
    if (!response) {
      throw new Error('Unexpected fetch call');
    }
    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      text: async () => response.body,
    };
  }) as unknown as typeof fetch;
}

describe('requestWhoAmI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedSilentBackgroundSamlRefresh.mockReset();
  });

  it('returns the JSON when signed in', async () => {
    answerWith({ status: 200, body: '{"Identifier":"1"}' });

    await expect(requestWhoAmI()).resolves.toEqual({ Identifier: '1' });
    expect(mockedSilentBackgroundSamlRefresh).not.toHaveBeenCalled();
  });

  it.each([401, 403])('refreshes after %i and retries who-am-I once', async (status) => {
    answerWith({ status, body: '' }, { status: 200, body: '{"Identifier":"1"}' });
    mockedSilentBackgroundSamlRefresh.mockResolvedValue(true);

    await expect(requestWhoAmI()).resolves.toEqual({ Identifier: '1' });
    expect(mockedSilentBackgroundSamlRefresh).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it.each([401, 403])('returns null after %i when refresh fails', async (status) => {
    answerWith({ status, body: '' });
    mockedSilentBackgroundSamlRefresh.mockResolvedValue(false);

    await expect(requestWhoAmI()).resolves.toBeNull();
    expect(mockedSilentBackgroundSamlRefresh).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('refreshes after an HTML login response and retries once', async () => {
    answerWith({ status: 200, body: '<html>Login</html>' }, { status: 200, body: '{"Identifier":"1"}' });
    mockedSilentBackgroundSamlRefresh.mockResolvedValue(true);

    await expect(requestWhoAmI()).resolves.toEqual({ Identifier: '1' });
    expect(mockedSilentBackgroundSamlRefresh).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('returns null for an HTML login response when refresh fails', async () => {
    answerWith({ status: 200, body: '<html>Login</html>' });
    mockedSilentBackgroundSamlRefresh.mockResolvedValue(false);

    await expect(requestWhoAmI()).resolves.toBeNull();
    expect(mockedSilentBackgroundSamlRefresh).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it('does not refresh when autoRefresh is false', async () => {
    answerWith({ status: 401, body: '' });

    await expect(requestWhoAmI({ autoRefresh: false })).resolves.toBeNull();
    expect(mockedSilentBackgroundSamlRefresh).not.toHaveBeenCalled();
  });

  it.each([429, 503])('throws for server response %i', async (status) => {
    answerWith({ status, body: '' });

    await expect(requestWhoAmI()).rejects.toThrow();
    expect(mockedSilentBackgroundSamlRefresh).not.toHaveBeenCalled();
  });
});
