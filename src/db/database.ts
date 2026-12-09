import * as SQLite from 'expo-sqlite';

import { migrations } from './migrations';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const database = await SQLite.openDatabaseAsync('nopulse.db');
  const row = await database.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;

  // Each migration runs in its own transaction, so a failed one leaves the file as it was.
  for (let version = currentVersion; version < migrations.length; version += 1) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(migrations[version]);
      await database.execAsync(`PRAGMA user_version = ${version + 1}`);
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
