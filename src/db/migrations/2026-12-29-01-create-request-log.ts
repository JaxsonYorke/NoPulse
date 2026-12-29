import { Migration } from './types';

export const createRequestLog: Migration = {
  name: '2026-12-29-01-create-request-log',
  sql: `
    CREATE TABLE request_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at INTEGER NOT NULL,
      label TEXT NOT NULL,
      method TEXT NOT NULL,
      status INTEGER,
      duration_ms INTEGER NOT NULL,
      error_type TEXT
    );
  `,
};
