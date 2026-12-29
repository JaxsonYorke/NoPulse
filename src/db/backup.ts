import { z } from 'zod';

import { getDatabase } from './database';

// What the person's own choices are made of: settings, course names and colours, the ticks and notes, and reminders. Brightspace
// data is not backed up (it comes back by itself), and nothing here is a password or a session. A restored reminder rings again
// because the alarms are planned from the reminders table whenever it changes.
const backedUpTables = ['settings', 'course_prefs', 'item_state', 'reminders'] as const;

// Everything the app saves on the phone, for "delete everything". The sign-in itself is not here (that is Sign out).
const allTables = [
  'settings',
  'course_prefs',
  'item_state',
  'reminders',
  'seen_items',
  'notification_log',
  'session_log',
  'request_log',
  'api_cache',
  'meta',
] as const;

const backupVersion = 1;

const backupSchema = z.object({
  app: z.literal('NoPulse'),
  version: z.literal(backupVersion),
  tables: z.record(z.string(), z.array(z.record(z.string(), z.union([z.string(), z.number(), z.null()])))),
});

export async function createBackupText(): Promise<string> {
  const database = await getDatabase();
  const tables: Record<string, unknown[]> = {};
  for (const table of backedUpTables) {
    tables[table] = await database.getAllAsync(`SELECT * FROM ${table}`);
  }
  return JSON.stringify({ app: 'NoPulse', version: backupVersion, tables }, null, 1);
}

export type RestoreResult = { ok: true; rowCount: number } | { ok: false; reason: string };

// Checks the text first and changes nothing if it is not a NoPulse backup of this version. Column names come from the text,
// so only columns the table really has are used. The whole restore is one transaction: all of it or none.
export async function restoreBackupText(text: string): Promise<RestoreResult> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'That is not a NoPulse backup.' };
  }
  const parsed = backupSchema.safeParse(json);
  if (!parsed.success) {
    return { ok: false, reason: 'That is not a NoPulse backup, or it is from a different version of the app.' };
  }
  const database = await getDatabase();
  let rowCount = 0;
  await database.withTransactionAsync(async () => {
    for (const table of backedUpTables) {
      const rows = parsed.data.tables[table];
      if (!rows) continue;
      const columns = (await database.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`)).map(
        (column) => column.name,
      );
      await database.runAsync(`DELETE FROM ${table}`);
      for (const row of rows) {
        const usable = Object.keys(row).filter((name) => columns.includes(name));
        if (usable.length === 0) continue;
        await database.runAsync(
          `INSERT OR REPLACE INTO ${table} (${usable.join(', ')}) VALUES (${usable.map(() => '?').join(', ')})`,
          usable.map((name) => row[name]),
        );
        rowCount += 1;
      }
    }
  });
  return { ok: true, rowCount };
}

export async function deleteEverythingSaved(): Promise<void> {
  const database = await getDatabase();
  await database.withTransactionAsync(async () => {
    for (const table of allTables) {
      await database.runAsync(`DELETE FROM ${table}`);
    }
  });
}

export type SavedCounts = {
  notes: number;
  reminders: number;
  courseColours: number;
  pinnedCourses: number;
  hiddenCourses: number;
};

// How much of the person's own data is saved on this phone, for the Your data page.
export async function countSavedThings(): Promise<SavedCounts> {
  const db = await getDatabase();
  const count = async (sql: string) => (await db.getFirstAsync<{ total: number }>(sql))?.total ?? 0;
  return {
    notes: await count("SELECT COUNT(*) AS total FROM item_state WHERE note IS NOT NULL AND note != ''"),
    reminders: await count('SELECT COUNT(*) AS total FROM reminders'),
    courseColours: await count('SELECT COUNT(*) AS total FROM course_prefs WHERE hue IS NOT NULL'),
    pinnedCourses: await count('SELECT COUNT(*) AS total FROM course_prefs WHERE pinned = 1'),
    hiddenCourses: await count('SELECT COUNT(*) AS total FROM course_prefs WHERE hidden = 1'),
  };
}
