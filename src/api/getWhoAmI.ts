import { z } from 'zod';

import { brightspaceBaseUrl, learningPlatformApiVersion } from './brightspaceConfig';

// Only the fields the app uses. Zod drops everything else the server sends.
const whoAmISchema = z.object({
  Identifier: z.string(),
  FirstName: z.string(),
  LastName: z.string(),
  UniqueName: z.string(),
});

export type WhoAmIUser = z.infer<typeof whoAmISchema>;

// Returns the signed-in user, or null when nobody is signed in.
// A network failure is not "signed out", so it is allowed to throw and the caller can tell the difference.
export async function getWhoAmI(): Promise<WhoAmIUser | null> {
  const url = `${brightspaceBaseUrl}/d2l/api/lp/${learningPlatformApiVersion}/users/whoami`;
  const response = await fetch(url, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    return null;
  }

  // Brightspace can answer 200 with the HTML login page instead of JSON, and that also means signed out.
  const body = await response.text();
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return null;
  }

  const result = whoAmISchema.safeParse(json);
  return result.success ? result.data : null;
}
