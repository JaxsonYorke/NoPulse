# 0022: A Your data page: backup, restore, clean up, delete

Date: 2026-12-08. Status: accepted as a design. None of this is built yet. It follows decisions 0006 and 0009.

## Why
Notes, reminders, course colours, pins, hidden courses, page layouts and settings live only on the phone, because nothing is sent anywhere.
That keeps them private, but reinstalling the app or losing the phone loses all of it.

## Decisions
- **A Your data page** (`YourDataScreen`), opened from Profile. It shows what is stored (counts, saved Brightspace data, downloads).
- **Back up to a file** the owner keeps (Files, Google Drive). They choose what goes in, and may add a password.
- **Restore from a file**: shows what is in it, then replaces or adds to what is on the phone (the newer wins). A bad file changes nothing.
- **A backup never holds** the Dal sign-in, grades, course content or downloaded files. This keeps the rule that nothing from Brightspace is
  stored in the repo or a backup.
- **Clean up** (clear saved Brightspace data, reset appearance and layouts) and **Delete everything**, which must be confirmed by typing
  "delete" and signs the person out.
- **Android's own Google backup** is an optional switch, off by default.

## Still open
- Whether the Google backup switch is wanted, since it puts notes in the person's Google Drive.
- Whether the app should remind the owner to back up now and then.
- Whether to offer a password, which makes a backup safer and easier to lose.
- Saving and sharing a file need Expo's file and sharing modules, not added yet. Nothing is added without asking.

## Where to see it
`docs/design/index.html`: `YourDataScreen`, opened from Profile, Your data.
