import { getDatabase } from './database';

export type CachedBody = { body: string; fetchedAt: number };

export async function readCache(key: string): Promise<CachedBody | null> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ body: string; fetched_at: number }>(
    'SELECT body, fetched_at FROM api_cache WHERE key = ?',
    [key],
  );
  return row ? { body: row.body, fetchedAt: row.fetched_at } : null;
}

export async function writeCache(key: string, body: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('INSERT OR REPLACE INTO api_cache (key, body, fetched_at) VALUES (?, ?, ?)', [
    key,
    body,
    Date.now(),
  ]);
}

// Used when signing out, so the next person to sign in finds nothing of the last one's.
export async function clearCache(): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM api_cache');
}
