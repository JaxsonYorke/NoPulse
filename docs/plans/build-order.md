# Build order

**The working plan is now `master-plan.md` (every feature, phase by phase, with the tests). This file is the short summary and is kept for reference.**

Thin slices: each ends with something real working on the owner's phone (decision 0027). Designs are in `docs/design/index.html`. Plans can
change. After each slice: type-check, run on the phone, update the docs, one commit per step (`guides/git-workflow.md`).

**Before every slice, ask the owner about any new package** (what it does, the plain alternative), try it in a throwaway install, and run
`npx expo-doctor`.

| # | Slice | Done when | Packages to decide |
|---|---|---|---|
| 0 | Sign-in and session check | Done (decisions 0003, 0010) | none |
| 1 | **Fetch layer and real Courses.** *(built, courses shown in the existing UI; waiting for the phone test in `guides/slice-1-device-test.md`)* `brightspaceGet`, the four errors, the queue, `api_cache` and the persister, the root offline pill, Courses with real data, loading, empty, error, signed-out and offline states | Courses list shows your real courses, still shows in airplane mode, and a forced 403 shows the sign-in banner | none (offline is detected from a failed call, see `architecture/data-layer.md`). A connectivity package waits for slice 4 |
| 1b | **Session probe.** Log when a session ends while idle, and whether a 15 minute ping keeps it alive (decision 0024) | A note in `guides/` with the measured lifetime | background task (throwaway) |
| 2 | **Today, real.** Merge dropbox, quizzes and calendar, de-duplicate, pull to refresh, the three views, then the database (migrations, `settings`, `item_state`) for done ticks and notes | Today matches what Brightspace shows, ticks survive closing the app | none |
| 3 | **Course page.** Overview widgets, News, Content, Files, Grades tabs (read only), `course_prefs` for colours, pins, hiding and the page layout | Open a real course and rearrange its tabs | none |
| 4 | **Alerts.** `seen_items`, baseline check, inbox (Notifications screen), local notifications, reminders, due-soon scheduling, notification settings | A real new announcement or due date gives one notification and no repeats | notifications, background task |
| 5 | **Grades and GPA.** Grades screen, weights, standing, "what do I need", GPA | Standing matches a syllabus by hand for two courses | none |
| 6 | **Detail pages.** Assignment, quiz, discussion, announcement, file and topic viewers, downloads | Open and read a real assignment and file | file viewing, saving and sharing |
| 7 | **Yours.** Appearance and onboarding, Your data (backup, restore, delete), search, feedback page | Backup then reinstall then restore works | none |
| 8 | **Ship it.** Updates from GitHub, release signing, privacy and licences pages, accessibility and large-text pass, widgets | A friend installs the APK and later updates it | widgets |

## Rules for every slice
- Fake data stays only in `docs/design/`. The app never ships it, and the repo is public.
- Each screen is built from its design, including every state in the viewer (loading, empty, error, signed out, offline).
- The screen's design notes list its data and its untested calls. Test those calls read only and record the answer in
  `guides/brightspace-api-findings.md` **before** relying on them.
- If a design turns out wrong when it meets real data, change the design in the same commit.
