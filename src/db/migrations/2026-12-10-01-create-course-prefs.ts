import { Migration } from './types';

// The details the owner typed over Brightspace's (decision 0029). A null column follows Brightspace. Pins, hiding, colours and the
// rest of course_prefs (see docs/architecture/database.md) are added by later migrations, when those features are built.
export const createCoursePrefs: Migration = {
  name: '2026-12-10-01-create-course-prefs',
  sql: `
    CREATE TABLE course_prefs (
      course_id TEXT PRIMARY KEY NOT NULL,
      nickname TEXT,
      title_override TEXT,
      code_override TEXT,
      term_override TEXT,
      past_override INTEGER
    );
  `,
};
