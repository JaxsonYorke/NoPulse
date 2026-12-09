# 0027: Data layer and local database

Date: 2026-12-09. Status: accepted. Settles decision 0006 (Drizzle) and fills in 0004. Details in
`architecture/data-layer.md` and `architecture/database.md`.

## Decisions (the owner chose these on 2026-12-09)
- **Fetched Brightspace data is kept in one JSON cache table** in the same SQLite file. TanStack Query holds data in memory while the app
  runs and saves each response (the call, the JSON, when it was fetched) to that table, so the app opens fast and works offline.
  Courses, work, grades and announcements do **not** get their own tables.
- **Your own data gets real tables**, written in **plain `expo-sqlite`**, with no Drizzle. A numbered list of migrations in
  `src/db/` and a few typed helper functions. Drizzle is not added (it needs a dependency and Metro and Babel setup for ten small tables).
- **Work is built in thin slices**, one feature end to end on the real phone each time (`plans/build-order.md`), not layer by layer.

## Consequences
- Search, GPA and the widget read the cache in memory (the data is small: about eleven courses). If a screen ever needs a real query over
  Brightspace data, that is the moment to add a table for it, with its own decision.
- What was already shown to the owner (so a notification is not sent twice) lives in its own table, `seen_items`, never in the cache,
  because the cache is rewritten on every refresh.
- Signing out deletes the cache but keeps your own data. Signing in as a different person asks before wiping your own data too.

## Not decided here
Libraries for notifications, background checks, connectivity, file saving and viewing, and widgets. Each needs a throwaway install and
an `expo-doctor` check, and the owner's approval, before it is added (see `plans/build-order.md`).
