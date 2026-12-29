import { reportApiProblem } from '../api/analytics';
import { ApiCallName } from '../api/analyticsEvents';
import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import { HttpError, OfflineError, SignedOutError } from '../api/brightspaceErrors';
import { fetchWithRequestLogging } from '../api/requestDebugLogger';
import { enqueueRequest } from '../api/requestQueue';
import { requestWhoAmI } from '../api/whoAmIRequest';

// The only door to Brightspace's own web pages, for what the API will not tell a student (docs/architecture/web-pages.md).
// Same rules as brightspaceGet: read only (GET), through the same queue, and every failure is one of the shared errors.
// `path` starts with /d2l/, for example "/d2l/lms/dropbox/user/folders_history.d2l?db=1&ou=2".
// `callName` is the fixed kind used if the page is refused or no longer looks as expected (never the address itself).
export function brightspaceWebGet(path: string, callName: ApiCallName): Promise<string> {
  return enqueueRequest(`web:${path}`, async () => {
    let response: Response;
    try {
      response = await fetchWithRequestLogging(callName, 'GET', () =>
        fetch(`${brightspaceBaseUrl}${path}`, {
          credentials: 'include',
          headers: { Accept: 'text/html' },
        }),
      );
    } catch {
      throw new OfflineError(`No connection for ${path}`);
    }
    // Brightspace sends a signed-out person to its login page (a redirect) instead of answering 401.
    if (response.status === 401 || /\/d2l\/login|\/d2l\/lp\/auth/.test(response.url)) {
      throw new SignedOutError(`Signed out (${path})`);
    }
    if (response.status === 403) {
      let whoAmI: unknown | null;
      try {
        whoAmI = await requestWhoAmI();
      } catch {
        throw new OfflineError(`No connection for ${path}`);
      }
      if (whoAmI === null) {
        throw new SignedOutError(`Signed out (${path})`);
      }
      reportApiProblem(callName, 403);
      throw new HttpError(403, path);
    }
    if (!response.ok) {
      reportApiProblem(callName, response.status);
      throw new HttpError(response.status, path);
    }
    return response.text();
  });
}
