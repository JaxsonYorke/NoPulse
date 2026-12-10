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
export async function cachedGet<T>(path: string, schema: z.ZodType<T>): Promise<Cached<T>> {
  try {
    const data = await brightspaceGet(path, schema);
    await writeCache(path, JSON.stringify(data));
    return { data, fetchedAt: Date.now(), fromCache: false };
  } catch (error) {
    if (error instanceof OfflineError) {
      const saved = await readCache(path);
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
