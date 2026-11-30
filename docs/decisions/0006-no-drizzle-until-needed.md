# 0006: No Drizzle until the local database is needed

Date: 2026-11-30. Status: accepted. Changes part of 0004.

## Decision
Start without Drizzle. Decision 0004 still stands for the rest: personal data lives in SQLite on the
phone with `expo-sqlite`, and Supabase is not used yet. Whether to add Drizzle or write plain SQL is
decided when Phase 3 starts, since only Phase 3 stores personal data.

## Reasons
- Phases 0 to 2 are read-only and need no personal database. TanStack Query holds fetched data.
- Drizzle adds a dependency plus Metro and Babel configuration for SQL migration files.
- Plain `expo-sqlite` is enough for a few small tables (done checkmarks, pinned courses).

## Revisit when
Phase 3 starts, or the local tables grow past a handful.
