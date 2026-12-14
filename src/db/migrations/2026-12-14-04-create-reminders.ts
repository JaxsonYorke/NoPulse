import { Migration } from './types';

// The student's own reminders, kept only on the phone. A reminder may belong to an item (item_id is the id Today builds)
// or stand alone. Finishing one deletes the row. They ring in phase 6; until then they only show in the app.
export const createReminders: Migration = {
  name: '2026-12-14-04-create-reminders',
  sql: `
    CREATE TABLE reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      title TEXT NOT NULL,
      course_id TEXT,
      item_id TEXT,
      remind_at INTEGER NOT NULL
    );
  `,
};
