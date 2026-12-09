import { z } from 'zod';

import { brightspaceBaseUrl } from './brightspaceConfig';
import { FormatError, HttpError, OfflineError, SignedOutError } from './brightspaceErrors';
import { getWhoAmI } from './getWhoAmI';
import { enqueueRequest } from './requestQueue';
import { setOffline } from '../utils/connectionState';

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
      setOffline(true);
      throw new OfflineError(`No connection for ${path}`);
    }
    setOffline(false);

    if (response.status === 401) {
      throw new SignedOutError(`Signed out (${path})`);
    }
    if (response.status === 403) {
      // Brightspace also answers 403 for things a student may not read, so ask "who am I" before deciding the session ended.
      if ((await getWhoAmI()) === null) {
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
export function brightspaceGet<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  return enqueueRequest(path, async () => {
    const json = await fetchJson(path);
    const result = schema.safeParse(json);
    if (!result.success) {
      throw new FormatError(
        path,
        result.error.issues.map((issue) => issue.path.join('.')),
      );
    }
    return result.data;
  });
}
