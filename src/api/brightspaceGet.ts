import { z } from 'zod';

import { brightspaceBaseUrl } from './brightspaceConfig';
import { reportApiProblem } from './analytics';
import { apiCallNameFor } from './apiCallName';
import { FormatError, HttpError, OfflineError, SignedOutError } from './brightspaceErrors';
import { requestWhoAmI } from './whoAmIRequest';
import { enqueueRequest } from './requestQueue';

// Waits before each retry of a busy or failing server. After the last one the error is shown, never looped.
const retryDelaysMs = [1000, 4000, 16000];

function wait(milliseconds: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}

async function fetchJson(path: string): Promise<unknown> {
  for (let attempt = 0; ; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(`${brightspaceBaseUrl}/d2l/api/${path}`, {
        credentials: 'include',
        headers: { Accept: 'application/json' },
      });
    } catch {
      throw new OfflineError(`No connection for ${path}`);
    }

    if (response.status === 401) {
      throw new SignedOutError(`Signed out (${path})`);
    }
    if (response.status === 403) {
      // Brightspace also answers 403 for things a student may not read, so ask "who am I" before deciding the session ended.
      let whoAmI: unknown | null;
      try {
        whoAmI = await requestWhoAmI();
      } catch {
        throw new OfflineError(`No connection for ${path}`);
      }
      if (whoAmI === null) {
        throw new SignedOutError(`Signed out (${path})`);
      }
      throw new HttpError(403, path);
    }
    if ((response.status === 429 || response.status >= 500) && attempt < retryDelaysMs.length) {
      await wait(retryDelaysMs[attempt]);
      continue;
    }
    if (!response.ok) {
      throw new HttpError(response.status, path);
    }

    // Brightspace can answer 200 with the HTML login page instead of JSON, and that also means signed out.
    try {
      return JSON.parse(await response.text());
    } catch {
      throw new SignedOutError(`Signed out (${path})`);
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
