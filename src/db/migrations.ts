// One SQL string per schema version, in order. Never edit one after the app has been installed by anyone:
// add a new one at the end instead. The tables are described in docs/architecture/database.md.
export const migrations: string[] = [
  // Version 1
  `
  CREATE TABLE api_cache (
    key TEXT PRIMARY KEY NOT NULL,
    body TEXT NOT NULL,
    fetched_at INTEGER NOT NULL
  );
  CREATE TABLE meta (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
];
