import { Migration } from './types';

// The owner's colour, pin and hide choices for a course, kept next to the typed details. A null column means
// "not chosen": automatic colour, not pinned, not hidden. SQLite adds one column per statement.
export const addCourseColourPinHide: Migration = {
  name: '2026-12-11-01-add-course-colour-pin-hide',
  sql: `
    ALTER TABLE course_prefs ADD COLUMN hue INTEGER;
    ALTER TABLE course_prefs ADD COLUMN pinned INTEGER;
    ALTER TABLE course_prefs ADD COLUMN hidden INTEGER;
  `,
};
