import { CoursePrefs } from '../types/course';
import { getDatabase } from './database';

type CoursePrefsRow = {
  course_id: string;
  nickname: string | null;
  title_override: string | null;
  code_override: string | null;
  term_override: string | null;
  past_override: number | null;
  hue: number | null;
  pinned: number | null;
  hidden: number | null;
};

export async function readAllCoursePrefs(): Promise<Record<string, CoursePrefs>> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<CoursePrefsRow>('SELECT * FROM course_prefs');
  const prefsByCourse: Record<string, CoursePrefs> = {};
  for (const row of rows) {
    const prefs: CoursePrefs = {};
    if (row.nickname !== null) prefs.nickname = row.nickname;
    if (row.title_override !== null) prefs.title = row.title_override;
    if (row.code_override !== null) prefs.code = row.code_override;
    if (row.term_override !== null) prefs.term = row.term_override;
    if (row.past_override !== null) prefs.isPast = row.past_override === 1;
    if (row.hue !== null) prefs.hue = row.hue;
    if (row.pinned !== null) prefs.isPinned = row.pinned === 1;
    if (row.hidden !== null) prefs.isHidden = row.hidden === 1;
    prefsByCourse[row.course_id] = prefs;
  }
  return prefsByCourse;
}

// Saves what the owner typed for one course. Empty prefs remove the row, so "nothing changed" leaves nothing behind.
export async function writeCoursePrefs(courseId: string, prefs: CoursePrefs): Promise<void> {
  const database = await getDatabase();
  if (Object.values(prefs).every((value) => value === undefined)) {
    await database.runAsync('DELETE FROM course_prefs WHERE course_id = ?', [courseId]);
    return;
  }
  await database.runAsync(
    `INSERT OR REPLACE INTO course_prefs (course_id, nickname, title_override, code_override, term_override, past_override, hue, pinned, hidden)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      courseId,
      prefs.nickname ?? null,
      prefs.title ?? null,
      prefs.code ?? null,
      prefs.term ?? null,
      prefs.isPast === undefined ? null : prefs.isPast ? 1 : 0,
      prefs.hue ?? null,
      prefs.isPinned ? 1 : null,
      prefs.isHidden ? 1 : null,
    ],
  );
}
