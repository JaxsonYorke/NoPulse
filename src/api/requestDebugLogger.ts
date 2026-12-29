import { ApiCallName } from './analyticsEvents';
import { isRequestDebugLoggingEnabled } from '../utils/requestDebugState';
import { appendRequestLog, reportRequestLogWriteError } from '../db/requestLog';

export type RequestLogLabel =
  | ApiCallName
  | 'session check'
  | 'Brightspace sign-in start'
  | 'Microsoft sign-in'
  | 'Brightspace sign-in response'
  | 'course file download'
  | 'Google Calendar/Tasks'
  | 'GitHub releases';

const safeMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

export async function fetchWithRequestLogging(
  label: RequestLogLabel,
  method: string,
  send: () => Promise<Response>,
): Promise<Response> {
  const shouldLog = isRequestDebugLoggingEnabled();
  const startedAt = Date.now();
  const loggedMethod = safeMethods.find((safeMethod) => safeMethod === method) ?? 'OTHER';

  async function saveLog(status: number | null, errorType: string | null) {
    try {
      await appendRequestLog({
        startedAt,
        label,
        method: loggedMethod,
        status,
        durationMs: Date.now() - startedAt,
        errorType,
      });
    } catch (error) {
      reportRequestLogWriteError(error);
    }
  }

  try {
    const response = await send();
    if (shouldLog) await saveLog(response.status, null);
    return response;
  } catch (error) {
    if (shouldLog) await saveLog(null, error instanceof Error ? error.name : 'unknown');
    throw error;
  }
}
