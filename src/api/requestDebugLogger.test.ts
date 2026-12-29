import { fetchWithRequestLogging } from './requestDebugLogger';
import { setRequestDebugLoggingEnabled } from '../utils/requestDebugState';
import { appendRequestLog, reportRequestLogWriteError } from '../db/requestLog';

jest.mock('../db/requestLog', () => ({
  appendRequestLog: jest.fn(),
  reportRequestLogWriteError: jest.fn(),
}));

const mockedAppendRequestLog = appendRequestLog as jest.MockedFunction<typeof appendRequestLog>;
const mockedReportWriteError = reportRequestLogWriteError as jest.MockedFunction<typeof reportRequestLogWriteError>;

describe('fetchWithRequestLogging', () => {
  beforeEach(() => {
    setRequestDebugLoggingEnabled(false);
    mockedAppendRequestLog.mockReset().mockResolvedValue(undefined);
    mockedReportWriteError.mockReset();
  });

  afterEach(() => {
    setRequestDebugLoggingEnabled(false);
  });

  it('does not persist requests when debug mode is off', async () => {
    const response = { status: 200 } as Response;
    const send = jest.fn().mockResolvedValue(response);

    await expect(fetchWithRequestLogging('assignments', 'GET', send)).resolves.toBe(response);

    expect(mockedAppendRequestLog).not.toHaveBeenCalled();
  });

  it('persists only the fixed label, method, status, and elapsed time', async () => {
    setRequestDebugLoggingEnabled(true);
    const response = { status: 200 } as Response;

    await fetchWithRequestLogging('assignments', 'GET', async () => response);

    expect(mockedAppendRequestLog).toHaveBeenCalledWith({
      startedAt: expect.any(Number),
      label: 'assignments',
      method: 'GET',
      status: 200,
      durationMs: expect.any(Number),
      errorType: null,
    });
  });

  it('persists the safe error type and rethrows network failures', async () => {
    setRequestDebugLoggingEnabled(true);
    const error = new Error('do not log this message');

    await expect(fetchWithRequestLogging('session check', 'GET', () => Promise.reject(error))).rejects.toBe(error);

    expect(mockedAppendRequestLog).toHaveBeenCalledWith({
      startedAt: expect.any(Number),
      label: 'session check',
      method: 'GET',
      status: null,
      durationMs: expect.any(Number),
      errorType: 'Error',
    });
    expect(JSON.stringify(mockedAppendRequestLog.mock.calls)).not.toContain(error.message);
  });

  it('keeps the network result and surfaces a database-write failure to the log screen', async () => {
    setRequestDebugLoggingEnabled(true);
    const writeError = new Error('database unavailable');
    const response = { status: 200 } as Response;
    mockedAppendRequestLog.mockRejectedValue(writeError);

    await expect(fetchWithRequestLogging('assignments', 'GET', async () => response)).resolves.toBe(response);

    expect(mockedReportWriteError).toHaveBeenCalledWith(writeError);
  });
});
