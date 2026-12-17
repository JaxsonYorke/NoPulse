import { NotificationKind } from '../utils/notificationKinds';
import { getDatabase } from './database';

// What the background check has seen, and the notifications it posted (migration 2026-12-15-01).

export type LoggedNotification = {
  id: number;
  kind: NotificationKind;
  title: string;
  courseId: string;
  createdAt: number;
  isRead: boolean;
};

export async function readSeenKeys(): Promise<Set<string>> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{ key: string }>('SELECT key FROM seen_items');
  return new Set(rows.map((row) => row.key));
}

export async function markSeen(keys: string[], now: number): Promise<void> {
  const database = await getDatabase();
  for (const key of keys) {
    await database.runAsync('INSERT OR IGNORE INTO seen_items (key, seen_at) VALUES (?, ?)', [key, now]);
  }
}

export async function forgetSeen(key: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM seen_items WHERE key = ?', [key]);
}

export async function insertLoggedNotification(
  kind: NotificationKind,
  title: string,
  courseId: string,
  createdAt: number,
): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('INSERT INTO notification_log (kind, title, course_id, created_at) VALUES (?, ?, ?, ?)', [
    kind,
    title,
    courseId,
    createdAt,
  ]);
}

export async function countLoggedSince(since: number): Promise<number> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM notification_log WHERE created_at >= ?',
    [since],
  );
  return row?.total ?? 0;
}

export async function readLoggedNotifications(): Promise<LoggedNotification[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<{
    id: number;
    kind: string;
    title: string;
    course_id: string;
    created_at: number;
    is_read: number;
  }>(
    'SELECT id, kind, title, course_id, created_at, is_read FROM notification_log ORDER BY created_at DESC, id DESC LIMIT 200',
  );
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind as NotificationKind,
    title: row.title,
    courseId: row.course_id,
    createdAt: row.created_at,
    isRead: row.is_read === 1,
  }));
}

export async function setLoggedRead(id: number, isRead: boolean): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('UPDATE notification_log SET is_read = ? WHERE id = ?', [isRead ? 1 : 0, id]);
}

export async function markAllLoggedRead(): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('UPDATE notification_log SET is_read = 1');
}

// For the debug page only: makes one announcement look new again, so the posting path can be tried. Returns false when
// there was none to forget.
export async function forgetOneSeenAnnouncement(): Promise<boolean> {
  const database = await getDatabase();
  const row = await database.getFirstAsync<{ key: string }>(
    "SELECT key FROM seen_items WHERE key LIKE 'news:%' LIMIT 1",
  );
  if (!row) return false;
  await forgetSeen(row.key);
  return true;
}
