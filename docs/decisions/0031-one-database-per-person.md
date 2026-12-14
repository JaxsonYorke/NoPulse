# 0031: One database file per signed-in person

Date: 2026-12-14. Status: accepted (the owner's idea). Built.

## Decision
- Every person who signs in gets their own SQLite file, `nopulse-<Identifier>.db`, where `Identifier` is the number from Brightspace's
  "who am I". The app only ever has one open, so no table has a user column and no query has to filter by person.
- Which person is current is kept in expo-sqlite's built-in key-value store (`expo-sqlite/kv-store`, key `currentUserId`). It lives outside the
  database files and needs no extra package.
- The id is set when "who am I" succeeds (`getWhoAmI`) and cleared by sign-out. With nobody signed in there is no database and
  `getDatabase()` fails on purpose.
- Sign-out clears the cookies and `api_cache`, closes the file, and keeps it on the phone. Signing in as the same person again opens the same
  file, so their pins, colours and notes are still there. A different person gets a new, empty file.
- When a session ends, everything fetched is dropped from memory (`queryClient`), so the next person never sees the last one's data.

## Why
Simpler and safer than a `user_id` column on every table: a missed filter can never leak one person's notes to another. Also lets "Delete
everything for me" be deleting one file.

## Not done
- The earlier `nopulse.db` (before this decision) is left where it is and is no longer read. The owner's test pins in it were not copied over.
- Not tested with a second real account yet (none available). Covered by reading the code and by the phone checks in `guides/login-device-test.md`.
