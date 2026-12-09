# 0016: Choices made in the second design review

Date: 2026-12-01. Status: accepted as designs. None of this is built yet. It follows decisions 0013, 0014 and 0015.

## Decisions
- **Pins are the app's own.** The app ignores Brightspace's course pins. A course is pinned or unpinned by holding it, and a pinned course
  shows a small pin. (Announcements pinned by an instructor still show in the Inbox, because that is part of what they said.)
- **Courses can be hidden**, by holding a course or from its own ⋯ menu. Hidden courses collect in a folded "Hidden" section at the bottom
  of Courses, where each can be unhidden.
- **Course content has four views and a button to switch**: a list with modules open in place, a list one module at a time, a sliding strip
  of sections, and a section picker with arrows. The "View" button in the app switches at any time, and the choice is kept on the phone.
- **Search** on the course Files and Content tabs, filtering as you type.
- **Reminders have a button** (a clock with the number waiting) next to the bell in the top bar. It opens a page of pending reminders.
- **Downloads are a choice**: view files in the app only, or save them to the phone. The first time someone downloads or opens a file they
  are asked, and Profile, Downloads changes it later, shows what is stored, and clears it.
- **The Today timeline is vertical and by the clock**, not by status like the list.
- **Feedback can point at things.** The feedback bubble starts a short "how it works" popup, then a floating pill above the tab bar lets
  the person tap anything, add a comment about it, and send them all at once to GitHub or by email. No screenshot by default.

## Still open
- Which content view is the default, and whether the view is per course.
- Whether a first-run setup flow (sign-in, downloads, notifications) is wanted on top of the first-download question.
- The exact way the pointing mode names what was tapped (it needs every part of the app to carry a name).

## Where to see it
`docs/design/index.html`: `CoursesScreen`, `CourseContentScreen`, `CourseFilesScreen`, `TodayScreen`, `RemindersScreen`, `DownloadsScreen`,
`ProfileScreen` and `FeedbackModeScreen`.
