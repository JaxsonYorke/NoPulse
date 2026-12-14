import { Migration } from './types';

// One row per setting that belongs to the person (decision 0033 first uses it, for the analytics answer). Values are
// plain text. It lives in the person's own database file (decision 0031), so each person has their own answers.
export const createSettings: Migration = {
  name: '2026-12-14-02-create-settings',
  sql: `
    CREATE TABLE settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `,
};
