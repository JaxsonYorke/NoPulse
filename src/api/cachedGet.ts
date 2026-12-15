import { z } from 'zod';

import { brightspaceGet } from './brightspaceGet';
import { OfflineError } from './brightspaceErrors';
import { readCache, writeCache } from '../db/apiCache';

export type Cached<T> = {
  data: T;
  // When the data was fetched from Brightspace (milliseconds), so a screen can say how old saved data is.
  fetchedAt: number;
  fromCache: boolean;
};

// Gets fresh data and saves it. With no connection it returns the saved copy instead, whatever its age.
// Any other failure is thrown, so the screen can show its error state.
// What is saved is the data AFTER the schema has cut it down, so two screens that read the same path with different schemas
// must give different `cacheTag`s, or one overwrites the other's fields (a saved copy would lose them when offline).
export async function cachedGet<T>(path: string, schema: z.ZodType<T>, cacheTag = ''): Promise<Cached<T>> {
  const cacheKey = cacheTag ? `${path}#${cacheTag}` : path;
  try {
    const data = await brightspaceGet(path, schema);
    await writeCache(cacheKey, JSON.stringify(data));
    return { data, fetchedAt: Date.now(), fromCache: false };
  } catch (error) {
    if (error instanceof OfflineError) {
      const saved = await readCache(cacheKey);
      if (saved) {
        const parsed = schema.safeParse(JSON.parse(saved.body));
        if (parsed.success) {
          return { data: parsed.data, fetchedAt: saved.fetchedAt, fromCache: true };
        }
      }
    }
    throw error;
  }
}
