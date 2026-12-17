import { Migration } from './types';

// seen_items remembers what the background check has already looked at, so nothing is announced twice. A key says what it
// is, for example "news:12345:678". notification_log is the list on the Notifications screen: one row for each
// notification the check posted. A grade's value is never stored here (decision 0013).
export const createSeenAndNotificationLog: Migration = {
  name: '2026-12-15-01-create-seen-and-notification-log',
  sql: `
    CREATE TABLE seen_items (
      key TEXT PRIMARY KEY NOT NULL,
      seen_at INTEGER NOT NULL
    );
    CREATE TABLE notification_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      course_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0
    );
  `,
};
