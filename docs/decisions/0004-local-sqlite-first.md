# 0004: Local SQLite for personal data, Supabase later if needed

Date: 2026-11-30. Status: accepted.

## Decision
Store personal data in SQLite on the phone using expo-sqlite and Drizzle. Do not use Supabase yet.

## Reasons
Free, fast, works offline, and the app does not yet need syncing between devices.

## Revisit when
Syncing to a laptop, a backend that runs while the app is closed, or backups become wanted.
