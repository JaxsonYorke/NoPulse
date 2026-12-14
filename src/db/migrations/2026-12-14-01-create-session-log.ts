import { Migration } from './types';

// Phase 3 testing only (decision 0024): when the session was checked, by what, and what Brightspace said. Times and
// yes/no results only, never cookies, tokens or page addresses.
export const createSessionLog: Migration = {
  name: '2026-12-14-01-create-session-log',
  sql: `
    CREATE TABLE session_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      checked_at INTEGER NOT NULL,
      source TEXT NOT NULL,
      result TEXT NOT NULL,
      minutes_since_last_check INTEGER,
      minutes_since_last_signed_in INTEGER
    );
  `,
};
