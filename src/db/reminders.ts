import { getDatabase } from './database';

export type Reminder = {
  id: number;
  title: string;
  courseId?: string;
  // The Today item it was made from, if any.
  itemId?: string;
  remindAt: number;
};

type ReminderRow = { id: number; title: string; course_id: string | null; item_id: string | null; remind_at: number };

export async function readAllReminders(): Promise<Reminder[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<ReminderRow>('SELECT * FROM reminders ORDER BY remind_at');
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    courseId: row.course_id ?? undefined,
    itemId: row.item_id ?? undefined,
    remindAt: row.remind_at,
  }));
}

export async function insertReminder(reminder: Omit<Reminder, 'id'>): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('INSERT INTO reminders (title, course_id, item_id, remind_at) VALUES (?, ?, ?, ?)', [
    reminder.title,
    reminder.courseId ?? null,
    reminder.itemId ?? null,
    reminder.remindAt,
  ]);
}

export async function updateReminderTime(id: number, remindAt: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('UPDATE reminders SET remind_at = ? WHERE id = ?', [remindAt, id]);
}

export async function deleteReminder(id: number): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM reminders WHERE id = ?', [id]);
}

export async function deleteRemindersForItem(itemId: string): Promise<void> {
  const database = await getDatabase();
  await database.runAsync('DELETE FROM reminders WHERE item_id = ?', [itemId]);
}
