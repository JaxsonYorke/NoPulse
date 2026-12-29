import { forgetGoogleAccessToken, googleAccessToken } from './googleAuth';
import { fetchWithRequestLogging } from '../api/requestDebugLogger';

export class GoogleApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

// One request to a Google REST API (Calendar and Tasks share it). A 401 (the token ran out) clears the saved token and tries
// once more with a fresh one.
export async function googleRequest(url: string, method: string, body?: unknown, isRetry = false): Promise<unknown> {
  const token = await googleAccessToken();
  const response = await fetchWithRequestLogging('Google Calendar/Tasks', method, () =>
    fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  if (response.status === 401 && !isRetry) {
    await forgetGoogleAccessToken(token);
    return googleRequest(url, method, body, true);
  }
  if (!response.ok) throw new GoogleApiError(`Google answered ${response.status}`, response.status);
  return response.status === 204 ? null : await response.json();
}
