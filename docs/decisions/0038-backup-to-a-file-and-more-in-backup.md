# 0038: Back up to a file, and back up reminders

Date: 2026-12-16. Status: **accepted** (owner: "let them do both").

- Your data → **Save a backup file** writes `nopulse-backup-YYYY-MM-DD.json` to a folder the person picks; **Restore from a file** reads one
  (`File.pickFileAsync` / `Directory.pickDirectoryAsync` in `expo-file-system`, no new package). The pasted-text restore and sharing the
  backup as text stay.
- The backup now also holds **reminders** (`reminders` table), so a reinstall brings the person's own reminders back; their alarms are
  planned again from the table. Still never in a backup: grades, course content, the sign-in, Google tokens.
- Other changes the same day: a quiz with no due date but a closing date uses the closing date as its due date (Brightspace's quizzes
  often have only start and end dates; found with the Data check); Search finds files from courses opened this session and the text of
  the person's notes on items; the optional course tabs Attendance and Progress open the real Brightspace pages in a web view, Bookmarks
  lists bookmarked topics from the course content (read only), and Completion points to Progress.
