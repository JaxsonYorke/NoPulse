import { Migration } from './types';

// IF NOT EXISTS because the first test installs ran these tables under the old numbered system. A new install has none.
export const createCacheTables: Migration = {
  name: '2026-12-09-01-create-cache-tables',
  sql: `
    CREATE TABLE IF NOT EXISTS api_cache (
      key TEXT PRIMARY KEY NOT NULL,
      body TEXT NOT NULL,
      fetched_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `,
};
