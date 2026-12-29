import { z } from 'zod';

import { brightspaceBaseUrl } from './brightspaceConfig';
import { reportApiProblem } from './analytics';
import { apiCallNameFor } from './apiCallName';
import { FormatError, HttpError, OfflineError, SignedOutError } from './brightspaceErrors';
import { fetchWithRequestLogging } from './requestDebugLogger';
import { requestWhoAmI } from './whoAmIRequest';
import { enqueueRequest } from './requestQueue';

// Waits before each retry of a busy or failing server. After the last one the error is shown, never looped.
const retryDelaysMs = [1000, 4000, 16000];

function wait(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

async function confirmSignedIn(path: string): Promise<void> {
  let whoAmI: unknown | null;
  try {
    whoAmI = await requestWhoAmI();
  } catch {
    throw new OfflineError(`No connection for ${path}`);
  }
  if (whoAmI === null) {
    throw new SignedOutError(`Signed out (${path})`);
  }
}

async function fetchJson(path: string, allowAuthRetry = true): Promise<unknown> {
  for (let attempt = 0; ; attempt += 1) {
    let response: Response;
    try {
      response = await fetchWithRequestLogging(apiCallNameFor(path), 'GET', () =>
        fetch(`${brightspaceBaseUrl}/d2l/api/${path}`, {
          credentials: 'include',
          headers: { Accept: 'application/json' },
        }),
      );
    } catch {
      throw new OfflineError(`No connection for ${path}`);
    }

    if (response.status === 401) {
      if (!allowAuthRetry) {
        throw new HttpError(401, path);
      }
      await confirmSignedIn(path);
      return fetchJson(path, false);
    }
    if (response.status === 403) {
      // Brightspace also answers 403 for things a student may not read, so ask "who am I" before deciding the session ended.
      await confirmSignedIn(path);
      throw new HttpError(403, path);
    }
    if ((response.status === 429 || response.status >= 500) && attempt < retryDelaysMs.length) {
      await wait(retryDelaysMs[attempt]);
      continue;
    }
    if (!response.ok) {
      throw new HttpError(response.status, path);
    }

    const body = await response.text();
    try {
      return JSON.parse(body);
    } catch {
      if (!/<(?:!doctype\s+html|html\b)/i.test(body)) {
        throw new FormatError(path, ['response']);
      }
      if (!allowAuthRetry) {
        throw new FormatError(path, ['HTML login response']);
      }
      await confirmSignedIn(path);
      return fetchJson(path, false);
    }
  }
}

// The only door to Brightspace. Read only: it can only GET. `path` starts after /d2l/api/, for example "lp/1.64/users/whoami".
// Identical requests in flight share one call, but each caller applies its OWN schema to the answer: sharing the parsed result
// would hand a caller a copy with the fields another caller's schema cut away.
export async function brightspaceGet<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  try {
    const json = await enqueueRequest(path, () => fetchJson(path));
    const result = schema.safeParse(json);
    if (!result.success) {
      throw new FormatError(
        path,
        result.error.issues.map((issue) => issue.path.join('.')),
      );
    }
    return result.data;
  } catch (error) {
    // Refused requests and unexpected shapes are reported (decision 0033) with only the kind of request and a number.
    if (error instanceof HttpError) reportApiProblem(apiCallNameFor(path), error.status);
    if (error instanceof FormatError) reportApiProblem(apiCallNameFor(path), 0);
    throw error;
  }
}
