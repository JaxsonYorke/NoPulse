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

  if (!response.ok) {
    return null;
  }

  // Brightspace can answer 200 with the HTML login page instead of JSON, and that also means signed out.
  try {
    return JSON.parse(await response.text());
  } catch {
    return null;
  }
}
