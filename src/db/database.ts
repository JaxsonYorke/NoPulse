import * as SQLite from 'expo-sqlite';

import { migrations } from './migrations';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync('nopulse.db');
  await database.execAsync(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY NOT NULL, applied_at INTEGER NOT NULL)',
  );
  const appliedRows = await database.getAllAsync<{ name: string }>('SELECT name FROM schema_migrations');
  const appliedNames = new Set(appliedRows.map((row) => row.name));

  // Each migration runs in its own transaction, so a failed one leaves the file as it was.
  for (const migration of migrations) {
    if (appliedNames.has(migration.name)) {
      continue;
    }
    await database.withTransactionAsync(async () => {
      await database.execAsync(migration.sql);
      await database.runAsync('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)', [
        migration.name,
        Date.now(),
      ]);
    });
  }
  return database;
}

// The one database for the whole app. Opened and migrated the first time anything asks for it.
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (databasePromise === null) {
    databasePromise = openAndMigrate().catch((error) => {
      // Forget a failed start so the next call can try again.
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}
