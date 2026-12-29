# Local database

Your own data, on the phone, in one SQLite file made with `expo-sqlite` and plain SQL (decision 0027). Brightspace data is **not** in these
tables except the cache, which is a single table. Nothing here is ever sent anywhere (decision 0009, still true with PostHog, decision 0033). Backup and delete are
`YourDataScreen` (decision 0022).

## Migrations
- Migrations are files in `src/db/migrations/`, named `YYYY-MM-DD-NN-what-it-does.ts` (the date, then a number for the day), each exporting
  `{ name, sql }`. `migrations/index.ts` lists them. Never edit one after the app has been installed by anyone.
- A `schema_migrations` table records the **name** of each one that has run. On start, run every listed migration not yet recorded, in
  name order, each in a transaction. A failed one stops the app with the error page and leaves the file unchanged. Because names, not a
  counter, are recorded, two branches that each add a migration merge without renumbering.
- (The first two builds used `PRAGMA user_version`. The first migration uses `IF NOT EXISTS` so those phones carry on.)
- Helper functions in `src/db/` (for example `getSetting`, `setSetting`, `listReminders`) return typed objects. Screens never write SQL.
- Backup is a **JSON export of these tables** (plus the schema version). Restore checks the version and refuses a newer one.

## Tables (version 1)
Times are Unix milliseconds. `item_key` is a stable text id, built as `kind:courseId:thingId`, for example `dropbox:12345:678`.

| Table | Columns | Holds | Used by |
|---|---|---|---|
| `settings` | `key` PK, `value` (JSON), `updated_at` | Appearance, notification, download, refresh and privacy choices, onboarding done | all settings pages |
| `course_prefs` (built so far: `course_id`, `nickname`, the four `*_override` columns, `hue`, `pinned`, `hidden`; the rest is added by later migrations) | `course_id` PK, `hue`, `pinned`, `pin_order`, `hidden`, `nickname`, `title_override`, `code_override`, `term_override`, `past_override` (null = follow Brightspace), `credit_hours`, `syllabus_url`, `layout` (JSON: tab order, hidden tabs, widgets, view style) | colours, pins, hiding, the details you typed over Brightspace's, the page layout, the syllabus link, GPA credits | Courses, course pages, GPA |
| `settings` (built) | `key` PK, `value` (text) | small settings that belong to the person. First use: `analyticsConsent` (`on` or `off`), decision 0033 | Privacy, onboarding, the PostHog filter |
| `item_state` (built, Today only so far) | `item_id` PK, `done_at` (ms), `note`. Unread overrides and the other screens will add columns in later migrations | done ticks and your notes on a Today row. `item_id` is the Today id, for example `assignment:12345:678` | Today |
| `reminders` (built) | `id` PK (auto), `title`, `course_id`, `item_id`, `remind_at` (ms). Finishing deletes the row. `status` and `notification_id` come with phase 6 | what you asked to be reminded about | Reminders, Today, Notifications |
| `seen_items` (built) | `key` PK (for example `news:{courseId}:{id}`, `baseline:{courseId}`), `seen_at` | what the background check has already looked at | Notification check |
| `notification_log` (built) | `id` PK (auto), `kind`, `title`, `course_id`, `created_at` (ms), `is_read`. Never holds a grade value | notifications the check posted | Notifications, bell count |
| `request_log` (built) | `id` PK (auto), `started_at`, fixed `label`, `method`, `status`, `duration_ms`, `error_type` | latest 500 direct fetch results while debug mode is on; no URL, course/item ID, headers, body, cookie or token | Request log (About, debug mode) |
| `bookmarks` | `id` PK, `course_id`, `title`, `url`, `created_at` | your own bookmarks (Brightspace's are read, not stored here) | Bookmarks tab |
| `weights` | `course_id`, `item_id`, `weight` (PK on the first two) | weights typed in where Brightspace gave none | Grades |
| `seen_items` | `item_key` PK, `fingerprint`, `first_seen_at`, `notified_at` | what has already been shown or announced | notification checks |
| `recent_searches` | `query` PK, `used_at` | the last few searches | Search |
| `api_cache` | `key` PK, `body`, `fetched_at` | the saved Brightspace responses | the data layer |
| `meta` | `key` PK, `value` | the signed-in person's `Identifier`, last backup time, first-check done | sign-in, Your data |

## One file per person
Each signed-in person has their own file, `nopulse-<Identifier>.db` (decision 0031). Every table below is that person's own, so none has a user column.

## Rules
- **Keys, not copies.** Rows refer to Brightspace things by `item_key` or `course_id` and never copy titles or grades into your own
  tables (a reminder keeps its own title because you typed it). So the data cannot go stale or leak a grade.
- **Never store** passwords, cookies, tokens, or grade values in these tables. `seen_items` keeps a fingerprint, not the score.
- `request_log` is local to the signed-in person's database and is cleared by "Delete everything"; it is not included in the personal-data backup.
- **Deleting a course** from Brightspace leaves its `course_prefs` and notes in place for 90 days, then a clean-up removes them.
- **Sign out** clears `api_cache`, `seen_items` and `meta.identifier`. Your own data stays.
- **Delete everything** drops every table and signs out.
- **Size:** everything but `api_cache` is tiny. `api_cache` is capped (see `architecture/data-layer.md`).

## Open
- A table for terms typed by hand for the GPA screen, if Brightspace no longer shows old terms.
- Whether `layout` stays a JSON column or gets a table (only if a query needs it).
