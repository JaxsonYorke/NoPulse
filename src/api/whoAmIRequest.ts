import { brightspaceBaseUrl, learningPlatformApiVersion } from './brightspaceConfig';
import { silentBackgroundSamlRefresh } from './backgroundLogin';
import { fetchWithRequestLogging } from './requestDebugLogger';
import { appendSessionLog } from '../db/sessionLog';

export const whoAmIPath = `lp/${learningPlatformApiVersion}/users/whoami`;

async function refreshWhoAmI(options?: { autoRefresh?: boolean }): Promise<unknown | null> {
  appendSessionLog('auto', 'Attempting silent refresh...');
  if (options?.autoRefresh === false) {
    return null;
  }

  let refreshed: boolean;
  try {
    refreshed = await silentBackgroundSamlRefresh(brightspaceBaseUrl);
    appendSessionLog('auto', refreshed ? 'signedIn' : 'Silent Refresh failed');
  } catch {
    appendSessionLog('auto', 'Silent Refresh failed');
    return null;
  }
  return refreshed ? requestWhoAmI({ autoRefresh: false }) : null;
}

// Asks Brightspace "who am I" and returns the JSON, or null when nobody is signed in.
// Goes straight to fetch (not through brightspaceGet) because brightspaceGet itself uses this to tell a signed-out 403
// from a plain "not allowed". A network failure is not "signed out", so it is allowed to throw.
export async function requestWhoAmI(options?: { autoRefresh?: boolean }): Promise<unknown | null> {
  const response = await fetchWithRequestLogging('session check', 'GET', () =>
    fetch(`${brightspaceBaseUrl}/d2l/api/${whoAmIPath}`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    }),
  );

  // Only 401 and 403 mean "not signed in". Any other failure (a busy server, 429, 5xx) says nothing about the session, so it
  // throws like a network failure and must not sign anyone out or end a session test.
  if (response.status === 401 || response.status === 403) {
    return refreshWhoAmI(options);
  }
  if (!response.ok) {
    throw new Error(`Brightspace answered ${response.status} to "who am I".`);
  }

  // Brightspace can answer 200 with the HTML login page instead of JSON, and that also means signed out.
  try {
    return JSON.parse(await response.text());
  } catch {
    return refreshWhoAmI(options);
  }
}
