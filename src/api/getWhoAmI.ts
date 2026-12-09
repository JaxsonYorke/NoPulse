import { z } from 'zod';

import { readCache, writeCache } from '../db/apiCache';
import { brightspaceBaseUrl, learningPlatformApiVersion } from './brightspaceConfig';

// Only the fields the app uses. Zod drops everything else the server sends.
const whoAmISchema = z.object({
  Identifier: z.string(),
  FirstName: z.string(),
  LastName: z.string(),
  UniqueName: z.string(),
});

export type WhoAmIUser = z.infer<typeof whoAmISchema>;

const cacheKey = `lp/${learningPlatformApiVersion}/users/whoami`;

// With no connection, the person who was last signed in is assumed to still be. That keeps the app usable offline.
async function readSavedUser(): Promise<WhoAmIUser | null> {
  const saved = await readCache(cacheKey);
  if (!saved) {
    return null;
  }
  const result = whoAmISchema.safeParse(JSON.parse(saved.body));
  return result.success ? result.data : null;
}

// Returns the signed-in user, or null when nobody is signed in.
// A network failure is not "signed out": it returns the last known user if there is one, and otherwise throws so the
// caller can tell the difference.
export async function getWhoAmI(): Promise<WhoAmIUser | null> {
  const url = `${brightspaceBaseUrl}/d2l/api/${cacheKey}`;
  let response: Response;
  try {
    response = await fetch(url, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    const savedUser = await readSavedUser();
    if (savedUser) {
      return savedUser;
    }
    throw error;
  }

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
  if (!result.success) {
    return null;
  }
  await writeCache(cacheKey, JSON.stringify(result.data));
  return result.data;
}
