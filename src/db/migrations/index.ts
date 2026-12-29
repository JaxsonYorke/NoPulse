import { createSeenAndNotificationLog } from './2026-12-15-01-create-seen-and-notification-log';
import { createCacheTables } from './2026-12-09-01-create-cache-tables';
import { addCourseColourPinHide } from './2026-12-11-01-add-course-colour-pin-hide';
import { createSessionLog } from './2026-12-14-01-create-session-log';
import { createItemState } from './2026-12-14-03-create-item-state';
import { createReminders } from './2026-12-14-04-create-reminders';
import { createSettings } from './2026-12-14-02-create-settings';
import { createCoursePrefs } from './2026-12-10-01-create-course-prefs';
import { createRequestLog } from './2026-12-29-01-create-request-log';
import { Migration } from './types';

// To add a migration: make a new file in this folder named YYYY-MM-DD-NN-what-it-does.ts and add it to this list.
// Never edit one after the app has been installed by anyone. The list is sorted by name when it runs, so two branches
// that each add a migration still merge cleanly. The tables are described in docs/architecture/database.md.
export const migrations: Migration[] = [
  createCacheTables,
  createCoursePrefs,
  addCourseColourPinHide,
  createSessionLog,
  createSettings,
  createItemState,
  createReminders,
  createSeenAndNotificationLog,
  createRequestLog,
].sort((a, b) => a.name.localeCompare(b.name));
