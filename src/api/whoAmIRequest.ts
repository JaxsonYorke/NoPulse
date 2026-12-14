import { brightspaceBaseUrl, learningPlatformApiVersion } from './brightspaceConfig';

export const whoAmIPath = `lp/${learningPlatformApiVersion}/users/whoami`;

// Asks Brightspace "who am I" and returns the JSON, or null when nobody is signed in.
// Goes straight to fetch (not through brightspaceGet) because brightspaceGet itself uses this to tell a signed-out 403
// from a plain "not allowed". A network failure is not "signed out", so it is allowed to throw.
export async function requestWhoAmI(): Promise<unknown | null> {
  const response = await fetch(`${brightspaceBaseUrl}/d2l/api/${whoAmIPath}`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  // Only 401 and 403 mean "not signed in". Any other failure (a busy server, 429, 5xx) says nothing about the session, so it
  // throws like a network failure and must not sign anyone out or end a session test.
  if (response.status === 401 || response.status === 403) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Brightspace answered ${response.status} to "who am I".`);
  }

  // Brightspace can answer 200 with the HTML login page instead of JSON, and that also means signed out.
  try {
    return JSON.parse(await response.text());
  } catch {
    return null;
  }
}
