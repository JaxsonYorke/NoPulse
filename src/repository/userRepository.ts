import CookieManager from '@preeternal/react-native-cookie-manager';
import { z } from 'zod';

import { requestWhoAmI, whoAmIPath } from '../api/whoAmIRequest';
import { readCache, writeCache } from '../db/apiCache';
import { getCurrentUserId, setCurrentUser } from '../db/database';
import { loadAnalyticsConsent } from '../hooks/useAnalyticsConsent';
import { recordSessionCheck } from './sessionCheckRepository';

// Only the fields the app uses. Zod drops everything else the server sends.
const whoAmISchema = z.object({
  Identifier: z.string(),
  FirstName: z.string(),
  LastName: z.string(),
  UniqueName: z.string(),
});

export type WhoAmIUser = z.infer<typeof whoAmISchema>;

// With no connection, the person who was last signed in is assumed to still be. That keeps the app usable offline.
async function readSavedUser(): Promise<WhoAmIUser | null> {
  if (getCurrentUserId() === null) {
    return null;
  }
  const saved = await readCache(whoAmIPath);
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
  let json: unknown | null;
  try {
    json = await requestWhoAmI();
  } catch (error) {
    await recordSessionCheck('app', 'offline');
    const savedUser = await readSavedUser();
    if (savedUser) {
      return savedUser;
    }
    throw error;
  }

  const result = whoAmISchema.safeParse(json);
  if (!result.success) {
    await recordSessionCheck('app', 'signedOut');
    return null;
  }
  // From here on the app uses this person's own database file (a different person means a different file).
  await setCurrentUser(result.data.Identifier);
  await loadAnalyticsConsent();
  await CookieManager.flush();
  await recordSessionCheck('app', 'signedIn');
  await writeCache(whoAmIPath, JSON.stringify(result.data));
  return result.data;
}
