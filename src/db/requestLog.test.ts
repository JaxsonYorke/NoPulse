import { getDatabase } from './database';
import { appendRequestLog, readRequestLog } from './requestLog';

jest.mock('./database', () => ({ getDatabase: jest.fn() }));

const mockedGetDatabase = getDatabase as jest.MockedFunction<typeof getDatabase>;

describe('requestLog', () => {
  const database = {
    withTransactionAsync: jest.fn(async (operation: () => Promise<void>) => operation()),
    runAsync: jest.fn().mockResolvedValue(undefined),
    getAllAsync: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetDatabase.mockResolvedValue(database as never);
  });

  it('stores safe request metadata and retains only the newest 500 entries', async () => {
    await appendRequestLog({
      startedAt: 123,
      label: 'assignments',
      method: 'GET',
      status: 200,
      durationMs: 40,
      errorType: null,
    });

    expect(database.runAsync).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('INSERT INTO request_log'),
      [123, 'assignments', 'GET', 200, 40, null],
    );
    expect(database.runAsync).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('DELETE FROM request_log'),
      [500],
    );
  });

  it('maps newest rows and clamps the read limit to the retained history', async () => {
    database.getAllAsync.mockResolvedValue([
      {
        id: 8,
        started_at: 123,
        label: 'session check',
        method: 'GET',
        status: null,
        duration_ms: 20,
        error_type: 'TypeError',
      },
    ]);

    await expect(readRequestLog(10000)).resolves.toEqual([
      {
        id: 8,
        startedAt: 123,
        label: 'session check',
        method: 'GET',
        status: null,
        durationMs: 20,
        errorType: 'TypeError',
      },
    ]);
    expect(database.getAllAsync).toHaveBeenCalledWith(expect.stringContaining('LIMIT ?'), [500]);
  });
});
