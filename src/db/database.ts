import * as SQLite from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';

import { migrations } from './migrations';

// Each signed-in person has their own database file, so the app only ever loads one person's data. Which person is
// remembered in a tiny key-value store that lives outside those files (expo-sqlite's own, no extra package).
const currentUserKey = 'currentUserId';

let opened: { userId: string; promise: Promise<SQLite.SQLiteDatabase> } | null = null;

// Brightspace's Identifier is a number in a string. Anything else is made safe for a file name.
function databaseFileName(userId: string): string {
  return `nopulse-${userId.replace(/[^A-Za-z0-9_-]/g, '_')}.db`;
}

async function openAndMigrate(userId: string): Promise<SQLite.SQLiteDatabase> {
  if (getCurrentUserId() !== userId) {
    throw new Error(`Cannot open database for ${userId} because the current user is ${getCurrentUserId()}`);
  }
  const database = await SQLite.openDatabaseAsync(databaseFileName(userId));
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

export function getCurrentUserId(): string | null {
  return Storage.getItemSync(currentUserKey);
}

// Called when Brightspace says who is signed in, and with null on sign-out. Switching person closes the old file.
export async function setCurrentUser(userId: string | null): Promise<void> {
  if (getCurrentUserId() === userId) {
    return;
  }
  if (userId === null) {
    Storage.removeItemSync(currentUserKey);
  } else {
    Storage.setItemSync(currentUserKey, userId);
  }
  const previous = opened;
  opened = null;
  if (previous) {
    await (await previous.promise).closeAsync();
  }
}

// The signed-in person's database, opened and migrated the first time anything asks for it. Nobody signed in means no database.
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  const userId = getCurrentUserId();
  if (userId === null) {
    return Promise.reject(new Error('No one is signed in, so there is no database to open.'));
  }
  if (opened === null || opened.userId !== userId) {
    const promise = openAndMigrate(userId).catch((error) => {
      // Forget a failed start so the next call can try again.
      opened = null;
      throw error;
    });
    opened = { userId, promise };
  }
  return opened.promise;
}
