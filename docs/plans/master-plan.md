# Master plan: from today to a finished NoPulse

Written 2026-12-10 after the owner asked for one plan that covers **every feature in the design viewer** (`docs/design/index.html`), with the
decisions made and the unknowns tested first. It replaces `build-order.md` as the working plan (that file stays as a short summary). Plans change:
when one does, change this file in the same commit.

How it was made, in three passes (the log is at the end):
1. **Pass 1:** every screen and component in the viewer, and every "Open questions" and "untested" line in its notes.
2. **Pass 2:** that list checked against the roadmap, `brightspace-gaps.md`, `open-questions.md`, decisions 0001 to 0029 and the code as it stands.
3. **Pass 3:** every screen name checked against this file, so nothing is left without a phase.

Related: decisions `0030` (what was decided for this plan), `guides/brightspace-api-findings.md` ("Fourth round" has today's test results),
`architecture/data-layer.md`, `architecture/database.md`.

---

## 1. Where we are

| Done | Notes |
|---|---|
| Design viewer, 43 screens and components | Fake data only in `docs/design/`. |
| Sign-in in a WebView, session check that works offline | Decisions 0003, 0010. Sign-out not built (needs the cookie library, already installed). |
| Data layer (decision 0027) | `brightspaceGet`, 4 typed errors, queue, `api_cache`, dated migrations. |
| Repository layer (decision 0028) | `courseRepository`, `userRepository`. Components grouped by kind. |
| Real Courses screen | Current courses only. Code, title and term read from the name. Edit details (decision 0029) built. Pull to refresh, offline pill. |
| Fake data screens | Today, Grades, Inbox, Notifications and most of Profile, each with a red banner. |

Nothing else is real yet. Everything below is still to build.

---

## 2. Decisions (all of them, one place)

Settled earlier: see `decisions/0001` to `0029`. Settled while planning: `decisions/0030`. The ones that shape the plan:

| Topic | Decision |
|---|---|
| Platform | Android first, iOS stays buildable (0009). Expo modules and dev builds, no Expo Router. React Navigation 7. |
| Data | No server. Everything on the phone. TanStack Query, Zod, plain `expo-sqlite`, JSON cache table (0027). |
| Reads | `brightspaceGet` is the one door. Low request rate. Cached. |
| Writes | Read-only, **except four, one at a time and tested first**: mark discussion posts read, bookmark a topic, mark a topic complete, mark an announcement read (the announcement one turned out to have no API, so it is phone-only). Never submit work. |
| Folders | `repository/`, dated migrations, components by kind (0028). |
| Tooling | Prettier and ESLint (0030). |
| Releases | GitHub Actions on a tag, signing key in a protected GitHub secret, GitHub-release update check in the app (0030, 0026). |
| Backup | A file saved through the share sheet (works with OneDrive). Automatic OneDrive sync later, only after a consent test. No Google (0030). |
| Today | Opens on the list. |
| Courses | One Work tab. Same page layout for every course. Past courses are read-only entries (they cannot be opened, see section 4). |
| Files | PDFs, images, video and text open inside the app. Office files open in another app. Page topics open in a WebView with the session. |
| Censor mode | Remembered. Covers every place a grade appears. A grade never appears in a notification. |
| Identity | App name NoPulse, id `com.jaxsonyorke.nopulse`. Final. |
| Edit details | The owner can type over a course's nickname, title, code, term and past status (0029). |

### Defaults I chose for the small questions
These were "Open questions" in the design notes. They are not important enough to stop for. Change any of them by saying so, and the plan
and the design change in the same commit.

| Screen | Question | Default |
|---|---|---|
| Courses | Layout choice also in Appearance? | No. It stays in the ⋯ menu. |
| Notifications | Grade-opening animation | A short fade, off with "reduce motion". |
| Today | Timeline or calendar first | List first (decided). |
| Grades | Censor remembered, and in notifications | Yes (decided). |
| Inbox | Name: Inbox or News | Inbox. |
| Course page | Layout per course | Same for all (decided). |
| Course content | How long is "the same visit" for read marks | Until the app is closed. |
| Course files | Variant A or B | A. |
| News tab | Share one component with Inbox | Yes, with phone-only read marks shared. |
| Course grades | Variant A or B | A. |
| Reminders | Repeat weekly | No in version 1. |
| Downloads | First-run flow | One question on the first download, plus a step in onboarding. |
| Feedback mode | Pick a whole screen too | Yes, the outline picks a whole screen as well as a row. |
| Work tab | One, two or none | One (decided). |
| Discussions | "Required to post" on Today | Yes, as a due item when the topic has a `DueDate`. |
| Assignment | Feedback and Censor mode | Yes, hidden until tapped. |
| Quiz | Offer a reminder when a quiz is about to open | Yes, one tap. |
| Discussion topic | Reading marks posts read in Brightspace | Yes, once the write is tested and approved (section 5). Until then, phone-only. |
| Announcement | Links open where | In the phone's browser, except links into Brightspace, which open in the WebView. |
| Onboarding | Variant | One variant for both first run and Profile. |
| File viewer | Word, Excel, PowerPoint | Another app (decided). |
| Topic viewer | Variant A or B | The WebView version for pages and anything with scripts. |
| Your data | Google backup switch | Removed (decided). |
| System notifications | Default grouping | By kind. |
| Attendance | Web view or drawn | Web view. |
| Class Progress | Show an overall number | Parts only, no overall number. |
| Bookmarks | Write to Brightspace | Yes after the write test (section 5). |
| Completion | Brightspace tick vs phone tick clear | Different icons, with the words "Brightspace" and "On this phone". |
| Error screen | Keep a log | Yes, the last 20 errors, with no names, grades or course names, attached to feedback only if the person agrees. |
| Update | GitHub Actions builds | Yes (decided). |
| Search | Where | The magnifier in the top bar, as designed. |
| GPA | Type in older terms by hand | Yes, and the app also saves a snapshot of each course's final standing while the course is open (past grades cannot be read later, see section 4). |
| Widgets | Which first | "Due soon" list. |
| Licenses | Direct or all | Direct dependencies, with a link to the full list. |
| Privacy | Formal policy needed | A plain page now. A written note from Dal IT before friends install (section 7). |
| Feedback | Email address | None. Feedback always goes to GitHub Issues (decided). The email option is removed from the design. |
| Login | Welcome screen | Straight to the sign-in page. |
| Appearance | One page or sub-pages | One page with grouped sections. |
| Notification settings | Nine switches too many | Keep nine, in three groups. |

---

## 3. What was tested on 2026-12-10, and what it changed

Full detail: `guides/brightspace-api-findings.md`, "Fourth round". Everything was read-only, about 60 requests, 700 ms apart, from the
owner's signed-in Chrome. Only counts, field names and statuses were recorded.

| # | Unknown | Answer | Effect on the plan |
|---|---|---|---|
| T1 | Student role wording | `Student` | The role filter in `courseRepository` is right. |
| T2 | Past courses | 20 older offerings come back with `CanAccess` false and an end date. Their grades are **403**. | The Past tab needs the unfiltered call. **Past courses cannot be opened or read.** Past grades must be saved while open or typed in. |
| T3 | Course code and term in names | 21 of 31 offerings fit the pattern. The rest are non-course offerings. Summer fits the "second year" rule. | The parser is right. Non-course offerings show with no code and no term. |
| T4 | Time zone | `America/Halifax` from `organization/info`. | Convert UTC to Halifax for every date. |
| T5 | Discussion calls | Topics 200. **Posts** (not threads) carry `IsRead`, `ThreadId`, `ParentPostId`, `Message`. Group restrictions 403. | Discussion screens are buildable. Unread counts come from `IsRead`. |
| T6 | Quiz attempts | **403** for a student. | Quiz results come from the grade value. The attempts list in the design is cut down. The quiz list has a `Password` field: never read or store it. |
| T7 | Announcement read state | **No field.** | Announcement "unread" is phone-only. Org-level news at the Organization unit works. |
| T8 | Downloads | `GET` with the session works, with ranges (`206`). No filename header. | Resumable downloads, streamed video, name from the topic title. |
| T9 | Page topics | Full HTML document with scripts. | WebView with the session. |
| T10 | Completion and bookmarks reads | No read calls found. Only the `Bookmarked` flag and `CompletionType` in the table of contents. | Bookmarks and Completion tabs are built from `content/toc`. Writes are untested. |
| T11 | Instructors | Classlist names instructors and TAs. **Email is empty.** | Instructors widget shows names and roles only. No email, no "copy address". Keep only instructors and TAs, never the rest. |
| T12 | Banner image | `ImageUrl` loads with the session. | An optional course header image is possible later. |
| T13 | Cross-course calendar | Still 400. | Loop over courses. |
| T14 | Dal's Acceptable Use Policy | Silent on automated access. One clause (4.3.1.13) could be read against the keep-alive. | Ask Dal IT in writing before friends install (section 7). |

---

## 4. Design changes the tests and decisions force

These are changes to `docs/design/index.html` and its notes. Each is made in the phase that builds the screen, so the design is never behind
the code. The numbers are used in the phases below.

| # | Change | Because |
|---|---|---|
| D1 | YourData and Onboarding: replace the Google Drive switch with "Save backup file" (share sheet, works with OneDrive) and "Restore from a file". | Decision 0030. |
| D2 | CourseScreen: remove "Use for all my courses". One layout for every course. | Decision 0030. |
| D3 | Instructors widget: remove "Email" and "Copy the address". Add "Open Brightspace email" (web view). Keep office hours. | T11. |
| D4 | Past courses (Courses Past chip): rows are not openable. Tapping shows what the app saved (final standing if it was captured) and a note that Brightspace no longer lets the course be opened. | T2. |
| D5 | GPA: "Past terms from Brightspace" becomes "Past terms the app saved, plus ones you type in". Add a "snapshot saved" state. | T2. |
| D6 | QuizDetail: replace the attempts list with the score from the grade, plus the quiz's rules. | T6. |
| D7 | Announcement "unread": say it is kept on this phone. No Brightspace tick. | T7. |
| D8 | Discussion topic: reading a thread marks it read in Brightspace only after the write is approved. Show a small "marked read in Brightspace" state. | Decision 0030. |
| D9 | Completion and Bookmarks tabs: built from the table of contents. Two icons for Brightspace's tick and the phone's tick. | T10. |
| D10 | CourseContent and Topic viewer: html and scripted topics open in the WebView variant. | T9. |
| D11 | CoursesScreen: non-course offerings show without a code or term. Hide stays the way to remove them. | T3. |
| D12 | Add a "Dal news" card source note: organization news. | T7. |

---

## 5. The unknowns still to test, and how

These need the phone, a library, or a yes from the owner for one item. Each has a place in a phase. Nothing here is guessed.

| # | Unknown | How | When | Needs |
|---|---|---|---|---|
| U1 | How long a Dal session lasts idle, how long in total, and when MFA returns | Decision 0024 test plan, run on the owner's phone. Record times only. | Phase 3 | background task library, throwaway |
| U2 | Does a 15 minute "who am I" keep the session alive | Same test, second run. | Phase 3 | same |
| U3 | Does Android run a background check every 15 to 30 minutes in practice, with battery saver and overnight | Log real gaps over 3 days. | Phase 3 | same |
| U4 | Does a foreground service (Live mode) work for this kind of app, and what does it cost in battery | Throwaway native test. | Phase 3, then only if U1 to U3 say it is needed | maybe a config plugin |
| U5 | Notification permission on Android 13+, exact alarms for reminders, channels | Throwaway install, then the real thing. | Phase 6 | `expo-notifications` |
| U6 | Does sign-out really sign out (clear the WebView session) | Build sign-out, test on the phone, sign in as a second account if available. | Phase 2 | cookie library (installed) |
| U7 | Does the session survive closing the app and a phone restart | Device test, write the result into `guides/login-device-test.md`. | Phase 2 | none |
| U8 | Is the grade weighting in Brightspace the same as the syllabus | Compare two courses by hand, owner and me. | Phase 7 | none |
| U9 | Do the four writes work and what do they need (XSRF token, exact call) | One item at a time, each with the owner's yes. Read first, then one write, then confirm in the web page. | Phases 5 and 8 | none |
| U10 | In-app PDF viewing: which library, how it handles a 100 page file | Throwaway install of two options, test on the phone. | Phase 8 | PDF viewer library |
| U11 | Does an APK install and update flow work (permission "Install unknown apps", FileProvider) | Throwaway test with two APK versions. | Phase 10 | install helper |
| U12 | Which widget library works with Expo 58 and the New Architecture | Throwaway test of `expo-widgets` and `react-native-android-widget`. | Phase 10 | widget library |
| U13 | Does OneDrive sign-in work for a personal app in Dal's Microsoft tenant | Try a sign-in with Microsoft's consent page. If admin consent is needed, stop. | After Phase 9, optional | auth library |
| U14 | How the app behaves with a 160 topic course and 11 courses (speed, memory) | Real data on the phone. | Phase 5 | none |
| U15 | Will Dal IT accept the app, and the keep-alive in particular | The owner writes to Dal IT. | Before friends install | none |
| U16 | Calendar sync to the phone's calendar: wanted at all? | Not designed. Decide after Today is built. | After Phase 4 | `expo-calendar` |

The package choices (U5, U10 to U13) follow the rule in AGENTS.md: ask first, say what it does and the plain alternative, throwaway install,
`npx expo-doctor`.

Candidate packages, from today's search (all unproven on this project):
- **Background checks:** `expo-background-task` (Android WorkManager, minimum interval 15 minutes, runs "sometime after", one worker for all tasks).
- **Notifications:** `expo-notifications` (local scheduled notifications, channels, Android 13 permission).
- **APK install:** `expo-intent-launcher` alone does not install an APK. A small helper such as `expo-apk-installer`, or a tiny native module with a FileProvider, is needed, plus the `REQUEST_INSTALL_PACKAGES` permission.
- **Widgets:** Expo's `expo-widgets` (no native code, limited components) or `react-native-android-widget` (draws a picture of a React view, needs a config plugin).
- **Network state:** `expo-network`.
- **Files:** `expo-file-system`, `expo-sharing`, `expo-document-picker` (restore a backup).
- **Fonts:** `expo-font` with an open font (Atkinson Hyperlegible).

---

## 6. The phases

Each phase ends with something real on the owner's phone (decision 0027). In every phase: type-check, lint, run on the phone, update the docs, one
commit per step (`guides/git-workflow.md`), remove the red FAKE DATA banner from any screen that goes real, and make every state in the viewer
(loading, empty, error, signed out, offline).

### Phase 1: Tooling and hygiene
**Status 2026-12-10: done.** Prettier, ESLint, the format commit, the lint fixes, Jest with `jest-expo` (11 tests) and the check workflow are in.
Small, done first so every later change is formatted the same way.
- Add Prettier (single quotes, 120 wide, trailing commas) and ESLint with the Expo preset. Scripts `npm run format` and `npm run lint`. **Ask before installing** (the owner has approved both).
- Format the whole repo once, in one commit that changes nothing else.
- A `.github/workflows/check.yml` that runs type-check and lint on every pull request.
- Unit tests for pure functions (`parseCourseName`, `applyCoursePrefs`, the request queue, the date helpers). **Ask before adding a test runner** (plain alternative: none).
- Docs: `guides/code-conventions.md` gets the formatting rules.
Done when: a pull request shows green checks.

### Phase 2: Courses, complete
**Status 2026-12-11: built, not yet tested on the phone.** Done: colour, pin and hide saved in `course_prefs` (migration 2026-12-11-01), Pin and Hide in the hold menu, the Hidden section, the Past tab from the unfiltered call (not openable), sign-out (cookies and `api_cache`). Left: Edit details on the Course page (the Course screen does not exist until Phase 5), the real Dal line on Profile, and the phone tests U6 and U7 (`guides/login-device-test.md`, checks g to k). `meta` is not created yet, so sign-out only clears the cookies and `api_cache`.
Screens: **CoursesScreen**, **Course colour sheet**, **CourseDetailsSheet**, **ProfileScreen** (name and sign-out), **LoginScreen** (sign-out loop), **SessionCheckScreen**, **MainTopBar**.
- **Past tab (D4, T2):** a second call without `canAccess` for the Past list. Past rows show the term and any saved final standing and are not openable.
- Non-course offerings (D11, T3): shown with no code or term.
- `course_prefs` grows the columns for colour (`hue`), `pinned`, `hidden`: Pin and Hide in the hold menu, the "Hidden" section, colours that survive closing the app. New dated migration.
- Edit details on the Course page ⋯ menu (design done, decision 0029).
- Sign-out (U6): clear the WebView session with the cookie library, clear `api_cache` and `meta`, keep the person's own data. Test the sign-out really signs out, and the second sign-in as another account if one is available.
- Profile shows the real name, user name and initials (already) and the real Dal line. The rest stays hidden until built.
- Session survives closing the app and a restart (U7). Write the result in `guides/login-device-test.md`.
- Top bar: real unread count comes later (Phase 6). The bell shows no number until then.
Data: `enrollments/myenrollments` (verified), `users/whoami` (verified), `organization/info` (verified, for the time zone).
Tests: U6, U7. Fake data removed from: Courses, Profile (partly).
Done when: pin, hide, colour and edited details all survive closing the app, past courses show, and sign-out works.

### Analytics and error reports (decision 0033)
**Status 2026-12-14: built, not yet tested with a real key.** PostHog sending, the filter (tested), the consent switch on Privacy and the
Privacy and About wording, the per-person consent (`settings` table) and the first-run onboarding page (page 8 only). Left: a project key in `.env`, a release build to try it, and the other nine onboarding pages.

**Offline pill (owner, 2026-12-15):** it stays a floating pill under the top bar (decision 0013), even though it can cover chips on the Inbox, Today and the Course page. Settled, do not change it to its own row.

### Phase 3: Session and background checks (spike)
**Status 2026-12-14: tooling built and the mechanism verified on the emulator. The timing tests (U1 to U4) have not started: they need the owner's phone for days.** Built: `expo-background-task` and `expo-task-manager` (approved), `session_log` table, `src/api/sessionCheckTask.ts`, and the testing page under Profile, About, Session log. Verified on the emulator: the task runs with the app's process dead, logs a signed-in answer and schedules itself again. Found: Android cancels the job on force-stop while the library still says it is registered, so the app registers it again on every start. The emulator cannot say how Android's battery management delays the real task (U3). Added (decision 0032): a debug mode (seven taps on the version in About) that shows the testing page, and automated idle-timeout and keep-alive tests on it.
Screens: none visible except a small hidden "Session log" under About. This phase exists to answer U1 to U4 before notifications are built.
- Throwaway install of `expo-background-task` (ask first). Register one task that asks "who am I" and appends the time and result to a small log table (`session_log`: time, result, gap since last).
- Run the test plan in decision 0024 for several days, on the owner's phone, with and without the 15 minute keep-alive.
- Record the numbers in `guides/session-lifetime.md` and update decisions 0023 and 0024 with what was found.
- If the keep-alive or the check does not hold, change the notifications design (sign-in-needed alert, warn-before-it-ends) to match.
- Live mode (U4): only built if the numbers show it is needed.
Tests: U1 to U4. Done when: the notes say how long a session lasts and how reliable a check is.

**Small basics (2026-12-15):** the Appearance theme (System, Light, Dark) is saved in `settings` (`theme`) and applied app-wide with React Native's `Appearance.setColorScheme`, and the Courses cards or compact choice is saved (`coursesLayout`), both through `useSavedSetting`. Profile no longer has fake data: its two summaries (Notifications "N on", Appearance) come from what is saved. Seen on the emulator: Dark applied at once, kept after a restart, and the layout kept after a restart. Still local only: the Courses sort. Other Appearance options in the design (colours, text, density) are not built.

**Grades tab, real (2026-12-15):** the bottom-tab Grades screen now reads the pinned courses' grade items and the student's marks (the same repository as the Course page's Grades tab), builds each course's standing so far (`buildGradeCourse`, tested), uses the saved Censor mode, and has no fake banner. Weighted average when every marked item has a weight (Brightspace's or one typed in), otherwise a plain average labelled estimate. Not checked against a syllabus (U8); the "new" tag is never shown because Brightspace gives no such flag; weights typed in are not saved. Seen on the emulator with CSCI 8892: 84% weighted from three 10% items, and Censor mode hides the values.

**Pull-to-refresh (2026-12-15):** the Inbox, the Course page's News, Work and Grades tabs, and the Grades tab now reload when pulled down (Today and Courses already did). Seen on the emulator on the Inbox and Grades.

**Reminders card (2026-12-15):** Today no longer shows an empty "Reminders · 0 / See all" header when none are missed or due today (the design hides the card then). Seen on the emulator with the Past switch on.

**Content tab (2026-12-15):** the Course page's Content tab lists the course's modules (`content/toc`: `contentRepository`, `buildContentTree`, `useCourseContent`, `ContentList`). Modules open in place and nest, the first one starts open, hidden modules and topics are left out, and a module shows "N new" for unread topics (Brightspace's `Unread` flag, so no last-seen tracking). A topic shows a lock, a pin if bookmarked, and its end date. Seen on the emulator with the real course: a Syllabus module with one topic and five more modules, one opened. UNVERIFIED: unread dots (every topic there was already read), nesting two levels deep, topics outside any module, the exact names of the nesting fields (`Modules`, `Topics`, `ModuleId`, `TopicId`; the response worked on the real course). Not built: opening a topic (Phase 8), the four layouts from the design (list, one at a time, strip, picker), the View switch, the file-type label (the meaning of `ActivityType` is not known).

**Discussions (2026-12-15):** the Course page's Discussions tab lists the forums (the first opens) and their topics (`discussionRepository`, `useDiscussions`, `DiscussionList`), and a topic opens `DiscussionTopicScreen` with its posts in reading order, replies indented (`buildDiscussionThread`), an unread dot from `IsRead`, author and date. Read only: opening a topic does NOT mark posts read in Brightspace (that write is untested, decision 0030). Author names are shown on the phone only. Seen on the emulator: the pinned course has no forums ("No discussions"); the FCS TAs course had a forum whose topic showed real nested posts. Also seen there: an instructor-pinned announcement and an unread one under "This week" (those Inbox cases are now verified). Not built: post counts and unread counts on the topic rows, group-restricted topics (a 403 shows as no topics), attachments, writing a post.

**Opening things (2026-12-15, Phase 8, first part):** tapping an announcement opens `AnnouncementScreen` (full text; links not tappable yet). Tapping an assignment, on Today (List and Timeline) or the Work tab, opens `AssignmentScreen`: title, due, status, the instructor's instructions and attached file names, read from the folders list (`assignmentRepository`). Nothing is submitted. Tapping a reminder on Today opens Reminders; any other Today item (quiz, event, checklist) opens its course. Seen on the emulator: both screens. UNVERIFIED: instructions with text (every assignment in the one real course has empty instructions), attached files, the student's own submission and feedback, rubric. Not built: quiz page (a student cannot read quiz attempts, T6), file viewer, topic viewer.

**Overview tab and a shared-request bug (2026-12-15):** the Course page now opens on **Overview** (like the design): cards for the latest announcements, what is due or overdue, "N new topics" in Content, and the standing so far, each with See all (`OverviewList`); a card with nothing to show is left out. Not built: Instructors (the app does not read the class list), Course links, Recent files. While building it a real bug showed up: two identical requests in flight shared one *parsed* answer, so a screen could get a copy with fields another screen's schema had cut (Grades lost the out-of denominator, which hid the standing). `brightspaceGet` now shares only the fetch and each caller applies its own schema, and `cachedGet` takes a `cacheTag` so two schemas on one path no longer overwrite each other's saved copy (the grade and instruction calls use one). Seen on the emulator: the Overview shows Announcements and "84% weighted, 3 items graded".

**Topic viewer and small Profile/About rows (2026-12-15):** a Content topic now opens: a Brightspace page opens in `TopicViewerScreen` (a web view with the app's own sign-in, only Brightspace pages load, other links go to the phone's browser), and a link to another site opens in the phone's browser. Seen on the emulator: a topic opened inside Brightspace's own page chrome while signed in (it said the assignment quicklink was unavailable, which was true for that old topic). A file topic (the syllabus PDF) shows a blank page and Android starts its own download, because Android's web view cannot show a PDF: the real file viewer (and the Downloads page) is still to build, and note that opening a topic may mark it viewed in Brightspace like opening it in a browser would. About now has working rows: Open Brightspace in the browser, Open source licenses (`LicensesScreen`, the direct dependencies with versions, each linking to npm), and Send feedback (opens a GitHub issue form in the browser with only the app and Android version filled in, the person writes and sends it).

**Search and the main top bar (2026-12-15):** the main screens' top bar now has Search and Reminders (a clock with the number waiting) beside the bell, like the design. `SearchScreen` searches what is already on the phone (courses, announcements from pinned courses, what is due), every typed word must match, nothing is sent to Brightspace. Seen on the emulator: "repor" found the announcement "Slight Change to Assignments". Not searched yet: files, notes, Content topics, reminders.

**Your data (2026-12-15, Phase 9 part):** Profile has a "Your data" page (`YourDataScreen`, `src/db/backup.ts`). **Share a backup** puts a versioned text (settings, course names and colours, ticks and notes; no reminders, no Brightspace data, no sign-in) in Android's share sheet. **Restore** takes that text pasted back, checks it first (right app and version, only columns the table really has, all or nothing in one transaction). **Delete everything saved on this phone** asks first, then empties every saved table and cancels scheduled alarms. Tested: share sheet seen on the emulator; the backup and restore logic by unit tests (3). Not tried on the emulator: restoring or deleting (typing JSON through adb mangles quotes). The design wanted a backup FILE and a file picker; a file picker needs another package, so this uses text instead (ASK the owner: add `expo-document-picker` for a real file?). Not built: Feedback and error screens beyond About's Send feedback row, Onboarding pages 1 to 7 beyond what exists.

**A tap on a notification opens its page (2026-12-15, Phase 6):** `useOpenOnNotificationTap` and `notificationTargetFor` (tested): a reminder opens Reminders, a notification with a course (or an item id like `assignment:{course}:{item}`) opens that course, sign-in-needed opens nothing, anything else opens Notifications. Works for a tap while the app runs and for the tap that launches it. Seen on the emulator with the 10-second test notification (opened Reminders). Not verified: a course notification and the cold-start tap (the app was running). Not built: Snooze and Mark done on the notification itself, opening the exact page (assignment, grade) rather than the course.

**GPA, this term only (2026-12-15, Phase 7 part):** a GPA chip on the Grades screen opens `GpaScreen`: this term's grade point average from each pinned course's standing (letter by the registrar scale in `letterGrade`, points on the 4.3 scale in `gradePoints`, tested), a what-if (− and + change a letter, a changed one is marked, Reset), credit hours per course (3, 4 or 6, start at 3), and Censor mode hides the numbers. Seen on the emulator: CSCI 8892 at 84% gave A- and 3.70, and + gave A and 4.00. Nothing is saved (credit hours would need a migration). NOT built: past terms typed by hand, the cumulative GPA, the goal calculator, the saved snapshot (D5). U8 (the maths against two syllabi) is still not done.

**Files tab (2026-12-15):** the Course page's Files tab lists every file found in the course's Content (`listCourseFiles`, tested): a topic whose link is a Brightspace path ending in a real file extension (pdf, docx, pptx, images, video and so on; quick links and pages are not files). Each row shows the name, its module path and a type pill; opening one goes to the topic viewer, so a file Android's web view cannot show starts an Android download. Seen on the emulator: the real course's Syllabus PDF is listed (my first version also listed Brightspace quick links as "D2L" files, fixed with a whitelist; the fixed version is covered by a test, not re-run on the emulator). Not built: search and a filter by type, upload dates and sizes, the in-app PDF viewer, the Downloads page.

**Per-course mute (2026-12-15, Phase 6):** Notification settings has a Courses list with a switch for each current course. A muted course gets no due-soon alarms and no background-check notifications (new things in it are still marked seen, so unmuting does not announce a backlog); the person's own reminders still ring. Saved in the same `notification_settings` JSON as `mutedCourseIds` (no migration; older saved settings read as none muted). Tested (2 unit tests) and seen on the emulator: the list shows, a switch saves its course id. Not built: the daily summary, quiet hours settings, grouping.

**Course page menu (2026-12-15):** the Course page has a ⋯ menu with **Edit details** (the same sheet as on Courses) and **Open in browser** (`/d2l/home/{id}` in the phone's browser). Seen on the emulator: the menu and the sheet open. Not built: **Rearrange** (tabs hide, reorder, add), and Change colour inside the sheet just closes it (the colour sheet is on Courses and Today). Also fixed: the launch-tap handler for notifications cleared its saved tap and ignores one older than two minutes, so an old tap cannot reopen a page every time the app starts.

**Small ones (2026-12-15):** Courses "Sort by what is due next" now works from Today's data (courses with something coming up first, soonest first; only pinned courses are asked about, so others count as nothing due; unverified on the emulator because nothing is due). A discussion topic shows "N posts · M unread" above its posts (not re-run on the emulator). The Files fix (quick links no longer listed) is confirmed on the emulator: only the syllabus PDF shows.

**Onboarding pages (2026-12-15, Phase 9 part):** `OnboardingScreen` is now the guided variant A with progress dots, Back/Next and Skip setup: Welcome, Theme, Layout (Courses as cards or compact), Alerts (due soon, grades, announcements switches plus the Android permission button), Helping improve NoPulse (the existing consent page), Backup (share-sheet backup) and All set. Each choice saves as it is made, using the same settings the real pages use. Profile has **Set up the app again** (`SetupAgainScreen`), which opens the same pages and returns to Profile; the usage-counts switch starts from the saved answer so repeating the setup cannot switch it off by accident. Not built because the setting itself does not exist yet: accent colours, text size, fonts, list styles, tab labels, content view, Downloads, Privacy switches (design pages 2 to 5 and 7 in part). Seen on the emulator: all seven pages, and Skip returning to Profile; the Allow notifications button and Back up now were not pressed.

**Design pass, first part (2026-12-15):** compared Today and Profile with `docs/design/index.html` (served locally, opened in the browser pane). Today matches in structure (title, date row, List/Timeline/Calendar switch, chips, Past switch, tab bar); the design was in dark and the emulator in light, so colours were not compared side by side. Profile was missing the **Send feedback** row, now added in the design's position (shared helper `src/utils/openFeedbackForm.ts`, also used by About); the design's **Downloads** row stays out until Downloads exists. Courses, Grades, Inbox and the settings pages have not been compared yet.

**Design pass, Courses (2026-12-15):** Courses compared with the design in light: header, Current/Past chips, ⋯ menu, Pinned and This term sections, card colours and layout match. The design's cards also show "N due soon" and "Next: ..." lines; the cards supported them but the data was never filled in, so `CoursesScreen` now fills both from Today's data (pinned courses only). Not seen on the emulator, because nothing is due in the pinned course; the new-posts pill ("1 new") is still not filled in.

**Design pass, Grades and Inbox (2026-12-15):** both compared with the design in light. Grades matches (Censor mode and GPA chips, course card with weighted percent and bar, items with weight pills and marks, the standing note). Inbox matches in layout (chips, Mark all read, group headings, rows with course, date, preview and ⋯ menu). Differences left on purpose: the design's **From Dal** chip and **Dal announcements** banner need Dal-wide announcements, a data source not yet found in the API (open item); unread rows show bold titles and a dot only when something is unread, and the sample account has none in the 14-day window. Settings pages (Notification settings, Appearance, About, Your data) not compared yet.

**Notification settings pass (2026-12-15):** compared with the design: it lists nine kinds, the app has switches for the ones that really ring. Added **My reminders** (off stops the phone alarms for the person's own reminders; unit-tested, switch seen on the emulator). Still not switches because nothing sends them yet: Quiz opens or closes, New feedback, Content opened, Daily summary, Sign-in needed. Appearance, About and Your data not compared yet.

**About pass (2026-12-15):** About compared with the design: icon, name, version, the "unofficial app" chip, the Your data card, and the More rows (Signed in as, Open Brightspace, Privacy, licenses, Send feedback) match; the two testing rows only show with debug mode on. Appearance and Your data not compared yet.

**Your data pass (2026-12-15):** compared with the design: added the "It stays on this phone" card and the "On this phone" counts (notes, reminders, course colours, pinned and hidden courses; `countSavedThings` in `src/db/backup.ts`, no migration). Seen on the emulator. Left out because they do not exist yet: Page layouts count, and the design's Saved Brightspace data and Downloads sizes. Appearance not compared yet.

**Appearance: accent colour and pure black (2026-12-15):** Appearance compared with the design: the design has about forty settings, the app had only Theme. Added **Pure black in dark mode** and the **Accent colour** swatches (ten hues plus Automatic = Dal gold). Both are saved in `settings` (`pureBlack`, `accent`), loaded once after sign-in (`useLoadAppearanceChoices`) and applied in `useTheme`, so every screen follows with no per-screen change. Seen on the emulator: blue accent on the tick, chips and tab, light and dark; pure black in dark; back to defaults. A chosen accent uses white text on it. **High contrast** (stronger text and borders) was added the same way and seen on the emulator. "Start Grades in Censor mode" already exists: Censor mode is remembered. **Labels under the bottom tabs** (Always, Selected only, Never; `src/components/ui/TabLabel.tsx`, setting `tabLabels`) was added too: Never seen on the emulator, Always restored, Selected only not seen. Still not built (each is one more setting read by `useTheme` or the text/spacing tokens): dark schedule, colour-blind colours, text size, font, bold, line spacing, row spacing, corners, list style, bell badge, dates and times, motion, vibrations, privacy switches, app icon, reset. Text size and spacing touch many files, so they need the owner's call on approach first.

**Reminders pass (2026-12-15):** Reminders compared with the design: top bar with "+ New", and the empty state (clock, "No reminders") match on the emulator; the grouped list (Missed, Today, Tomorrow, Later) was not seen because the sample account has no reminders. Search, GPA, Licenses, Privacy, Downloads, Update and Error screens are not compared yet. Text size needs the owner's go-ahead (see the open question: an app `Text` component and about 60 import changes, since patching React Native's Text is not possible in 0.88).

**GPA pass (2026-12-15):** compared with the design: the course rows (code, course, now %, − letter +, credits) and the number on top match. Missing, as already listed: Cumulative and Finished terms numbers, the goal control, and the term tabs (Fall 2026 now, Winter 2026, Fall 2025) with their own course lists. They need past terms saved on the phone, which needs a migration and the owner's decision on how past terms are entered. Search, Licenses, Privacy, Downloads, Update and Error not compared yet.

**Search pass (2026-12-15):** compared with the design: added the scope chips (All, Courses, Work, News) and **Recent** searches saved on the phone (`recentSearches` in `settings`, up to six, saved when the person presses search, tap to reuse, Clear recent); `src/utils/recentSearches.ts` with 4 tests. Seen on the emulator. No Files or Yours chips, because files and notes are not searched yet. Licenses, Privacy, Downloads, Update and Error not compared yet.

**Privacy pass (2026-12-15):** the design's Privacy page text (short version card, Who it talks to, Never sent, the usage switch, Error reports always on) was read against `PrivacyScreen` and matches; it was written from the design. Licenses is the one page that differs on purpose (the design lists sample packages; the app lists the real direct dependencies). Downloads, Update and Error are not compared because the features behind them are not built.

**Text size and a Courses card fix (2026-12-15):** Appearance has **Text size** (Small 0.9, Default, Large 1.15, Extra large 1.3, Huge 1.5), saved as `textSize`. React Native's `Text` cannot be patched in 0.88, so the app has its own `src/components/ui/Text.tsx` (React Native's Text with the font size scaled) and 57 files changed one import line to use it; new screens must import `Text` from there, not from `react-native` (see AGENTS.md). Seen on the emulator: Extra large and Huge scaled every screen, back to Default. TextInput is not scaled yet. Courses: a card with no term no longer keeps a blank line under the title. What still differs from the design on Courses is data, not layout: Brightspace names that do not follow Dal's pattern give no code (blank banner) and no term, and the instructor ("Fall 2026 · Prof. Rivera") is not fetched. The owner can fill code and term with Edit details.

**Courses banners (2026-12-15):** a course whose name does not follow Dal's pattern now shows Brightspace's own short code in the banner and tile (for example ONLC.FCS.TS, tile ONLC), so no card is blank like the design never is; courses that fit the pattern still use the code from the name. Seen on the emulator in Cards and Compact list. Still different from the design, because the data is not fetched: the term for those courses and the instructor ("Fall 2026 · Prof. Rivera").

**Course page design pass (2026-12-15).** The Course page now has the design's coloured header (code, name, term, instructors from the classlist, Syllabus button that opens a file named syllabus or course outline), underlined tabs, an Instructors card (names only; no Email because Dal's classlist email is empty) and "Rearrange tabs" in the ⋯ menu (order and hide, one layout for every course, setting `courseTabs`). Grades that are only a letter are listed but not counted in the percentage. Not built: Course links, Overview widget rearranging, Email buttons.

**Course Overview and Grades (2026-12-15).** Overview widgets (Announcements, Due soon, New in Content, Grades, Instructors) can be moved and hidden from the ⋯ menu, "Rearrange Overview" (setting `courseWidgets`). The Grades widget and the Grades tab now follow the design's Grades screen: the standing with a bar, then each item with its weight and the letter Brightspace shows; tapping an item opens its assignment (found by the folder's grade item id). Not built: "What do I need?", the feedback sheet, Course links.

**Course tabs design pass (2026-12-15).** Content now has the design's filters (All, New, Has a due date), search, the View menu with all four views (kept as `contentView`), coloured file tiles, New and Locked pills, and Expand/Collapse all. Files has search, kind chips, View (one list or grouped by module, `filesView`), sort and tiles. Work has the View menu (one list, or grouped by status, `workView`), "Rearrange filters" (`workFilters`) and tiles. Discussions has an All / Required to post filter and badges. Not built: file sizes and dates and keeping files on the phone (needs the download feature), Work group rearranging, the News compact view, the Discussions flat list and unread counts, quiz and assignment detail extras.

**PDF viewer and censor on Overview (2026-12-15):** a PDF (the Syllabus button, a Files row or a Content topic whose link ends in .pdf) now opens in `PdfViewerScreen`: the file is fetched with the person's own Brightspace sign-in (a plain GET), checked to start with %PDF (a signed-out answer is a web page) and handed to a small page inside the app (`android/app/src/main/assets/pdfviewer/viewer.html`) that draws it with pdf.js (`pdfjs-dist` 3.11.174, new dependency, files copied from `node_modules/pdfjs-dist/build` and `web`). Why not a native PDF library: I first used `react-native-pdf`, but its text selection works only on iPhone, and the owner wants to select and copy text, so it was removed. pdf.js puts a real text layer on each page: long-press selects, with Android's Copy / Share / Select all / Web search bar (seen on the emulator with the real syllabus). Pages draw as they scroll near; pinch zooms the whole page (it does not redraw sharper). Android only (the page loads from `file:///android_asset`). Not built: find in the document, jump to a page, saving a file to Downloads. Other files still go to the web view. Censor mode now also hides the standing and each letter in the Course Overview's Grades section, and a tab opened from a "See all" link scrolls into view in the tab row.

### Feedback (2026-12-15)
The feedback bubble and both feedback screens of the design are built, see decision 0015. Pointing at a thing in feedback mode
works through named targets on the shared pieces (rows, cards, chips, tabs, icon buttons), so a new shared piece should call
`useFeedbackTarget` with a fixed name. GitHub only, no screenshot. Variant B of `FeedbackScreen` (write it first) is not built.

### Course Work, Files, News and Grades tabs follow the design (2026-12-15)
- **Work:** the due date has its own line and tags sit below: status, "Opens Dec 7", time limit, attempts, "Feedback". Quiz time limit, attempts and opening date come from the quiz list (`SubmissionTimeLimit`, `AttemptsAllowed`, `StartDate`; field names verified, object shapes UNVERIFIED, so anything unexpected shows no tag). "Feedback" shows when the grade for the assignment has instructor comments.
- **Files:** rounded search box with a magnifier. Not built: size and age per row and the download button (Brightspace's content table gives neither; downloads belong with the Downloads page).
- **News (a course):** no course dot or code, no date headings, the unread dot sits next to the time, no ⋯ button on the row (long press still has the menu), and View ▾ switches previews and compact.
- **Grades (a course):** "84% A-" headline, "What do I need?" letter picker (A+ to B, `src/utils/whatDoINeed.ts`; only when every item has a weight and the weights add up to 100%), groups by kind of work (guessed from the item name), weight tag, score, percent and letter per row. The design's "in date order" view is "in course order" here, since grade items have no dates.

### Course Discussions tab follows the design (2026-12-15)
One list of topics (not forums that open), newest activity first, each with "N threads · N posts · last 2h ago", unread in bold with a "N new" tag and dot, "Required to post" and "Closed" tags. Filters All, Unread, Required to post; View ▾ groups by forum. The counts come from each topic's posts call, so a course opens with one request per forum and one per topic (all through the request queue, saved copies reused, and the topic page reuses the same posts). The Content tab already matched the design when checked (sections open in place, "N new" and "Opens" tags), so it was left as it is.

### Overview: Course links and Recent files (2026-12-15)
Two new Overview sections, both built from the Content table of contents (no new request): Course links (topics that lead to another website, first three, open in the browser) and Recent files (files newest first by the topic's `LastModifiedDate`, first three, open in the app; See all goes to Files). The instructors section shows three people and "N more" because a big course lists dozens. Anyone who already saved a custom Overview layout will not see the two new sections until the layout is reset, since the saved list names what is shown. Still not built: the Email button (Dal's class list has no addresses). `LastModifiedDate` is read leniently and its format is unverified.

### Downloads page and kept files (2026-12-15)
A PDF opened from a course (Syllabus, Files, Content, Overview) is now kept in the app's private folder (`Paths.document/downloads/<courseId>/`, code in `src/files/storedFiles.ts`, using `expo-file-system`, already installed) and opens from there next time without the network. Profile has a **Downloads** row; `DownloadsScreen` shows the three "When I open a file" choices (saved as `downloadsOpenChoice`) and "On this phone": total, then each course with its file count and size, and Remove (deletes that course's folder). The viewer and topic viewer take an optional `courseId` route param. Not built: the first-time question and Save to my phone (the choice is saved, files are kept in the app either way, so the setting does nothing yet), Only on Wi-Fi (needs a network-state package, not added), Download new files by themselves, and non-PDF files (they still go to the web view and are not kept). Seen on the emulator: syllabus opened and kept (118 KB), page lists it under its course, Remove emptied it.

### Google Calendar sync (2026-12-16, decision 0036)
Profile > Google Calendar connects the person's Google account and keeps a calendar named **Brightspace** in step with what Today lists (assignments, quizzes, discussion due dates, course events; not the person's own reminders). One event per item, the half hour ending at the due time, no Google alarms; moved items are changed and removed ones are deleted. Google Calendar's REST API over `fetch` (`src/calendar/`), sign-in with `@react-native-google-signin/google-signin` (new dependency, needs a rebuilt APK), scope `calendar.app.created` only. `planCalendarSync` decides what to add, change and remove (6 tests); `useCalendarSync` runs it from Today when the list changes, and Sync now runs it by hand. **Needs the owner's one-time Google Cloud setup** (`docs/guides/google-calendar-setup.md`) before sign-in can work, The round trip was tested on the emulator on 2026-12-16 (add, move, remove). An **Include past work** switch (default on) also sends the 90-day Past group and overdue work, and submitted items get a tick. An optional **Assignments and quizzes as tasks** switch (default off) moves those into a Google Tasks list named Brightspace, the due day in the task's Deadline field, the day it was released (Brightspace's availability start) in its date/time field, and the due time in the title (`planTaskSync`, 7 tests; needs the Tasks API and `tasks` scope in Google Cloud, see the setup guide). Run against the real Google Tasks list on the emulator on 2026-12-16: add, change, tick and remove read back correctly. Leaves the phone: title, course code and name and due time of upcoming items, to the person's own Google account (AGENTS.md and the Privacy page say so). Not built: choosing courses or types, removing the calendar from the app, reading Google events into Today.

### Phase 4: Today
**Status (2026-12-14): built, with the checks below still to do.**
- Today lists real assignments, quizzes, course calendar events and discussion topics with a due date, in Dal's time zone (America/Halifax), with the Submitted date and pull to refresh. Overdue shows for 14 days, the list looks 90 days ahead, and events that already started are dropped.
- Done ticks and notes are saved on the phone (`item_state`, survive restarts, seen on the emulator).
- Reminders are saved on the phone (`reminders` table, migration `2026-12-14-04`): from a row's menu or sheet, from + New on the Reminders screen (new, pushed from Today's "See all"), with snooze, finish and delete. Missed and due-today ones sit at the top of the list; all of them also show on the Timeline and Calendar with the All filter. They only show in the app until phase 6 makes them ring.
- The Timeline is the design's vertical clock layout. The Calendar view draws the real items.
- Seen on the emulator with the real Dal account: one overdue assignment, ticking it, setting and finishing a reminder, and the Reminders screen.
- **Submitted (found 2026-12-14 on the phone):** Dal answers the submissions call with 403 for at least one assignment, and the assignment record itself hides submission counts (-1). So "submitted" cannot always be read. The app now also treats a posted grade (grades call, matched through the folder's `GradeItemId`) as handed in; an ungraded assignment can only be marked with the manual Done tick.
- **Submitted, built (2026-12-14), unverified on the phone:** the web app's own page `/d2l/lms/dropbox/user/folders_history.d2l?db={folderId}&grpid=0&isprv=0&bp=0&ou={courseId}` answers 200 and lists the student's submitted files with their dates (the file page `folder_submit_files.d2l` answers 403). It is read by `src/brightspaceWeb/` (decision 0034) when the API answers 403; a changed page is reported to PostHog and shows as unknown.
- **Past switch (2026-12-14, owner's request):** a "Past" switch at the right end of Today's chip row. On, the List gets a Past group (newest first): late work that was handed in or graded, plus work older than the 14-day Overdue window that was ticked done, from the last 90 days. It reads 90 days back instead of 14 (more requests, so only while on) and keeps its own saved list. Timeline and Calendar do not show past work. Seen working on the emulator.
- **Going back (owner's request, built 2026-12-15):** the Calendar has ‹ › arrows that move the five-week grid a week at a time, with a Today button to come back; the Timeline has "Show earlier days" (7 days a press, up to 90), skipping empty earlier days. Both views now show even when nothing is due (before, "Nothing due" hid them). They only have what Today has read: 14 days back normally, 90 with the Past switch on, so earlier than that is empty. Seen on the emulator with Past on: Dec 4 had its dot and its item on the Calendar and sat under its own day on the Timeline.
- **Speed (found 2026-12-14):** each call takes 50 to 300 ms; the wait is the queue (one start per 250 ms) times about 55 calls for 12 courses. Today follows every current, visible course (decision 0039), queries each course separately, and shows its fresh results as they arrive. Saved results are reused per course while requests are pending; the shared request queue and its rate limits are unchanged. A refused request is reported to PostHog as an `api problem` (fixed kind and status number only, decision 0033).
- UNVERIFIED on real data: calendar events and discussion topics (no error, but nothing showed; Dal's account may have none upcoming, or the field names may differ), the Submitted badge, the Today / Tomorrow / Later groups, calendar dots, and the Now line between items.
- Not built: checklists (not in the Phase 4 sources), a separate CalendarScreen (the design has none; the Calendar is a view inside Today), opening an item (needs the course page).
- Still to do from the plan: compare Today with Brightspace's own calendar for the same week by hand.
Screens: **TodayScreen** (list, timeline, calendar), **CalendarScreen**, the **Reminders** entry points on Today, done ticks and notes (**RowSheet**).
- Sources: dropbox folders (due dates, verified), quizzes (verified), per-course calendar events (verified), discussion topics with a `DueDate` (verified shape, topic list 200). Merge, remove duplicates, convert UTC to Halifax time (T4).
- "Submitted" and its date from the submissions call (verified earlier).
- Loop over the current courses, 2 at a time with the queue, caching each response. Pull to refresh.
- Database: `settings`, `item_state` (done ticks, unread overrides, notes), `reminders` (created here, scheduled in Phase 6). New dated migrations.
- Local reminders on Today and the Reminders screen are stored here. They ring in Phase 6.
- Today opens on the list (decided). Timeline and calendar one tap away. The grouping, the overdue and "due soon" rules come from the design.
- Decide after this phase whether calendar sync to the phone is wanted (U16).
Tests: compare Today with Brightspace's own calendar for the same week, by hand. Done when: ticks survive closing the app and Today matches Brightspace.

### Phase 5: The course page and its tabs
Screens: **CourseScreen** (Overview and its widgets), **CourseContentScreen**, **CourseFilesScreen**, **CourseNewsScreen**, **CourseGradesScreen** (read only here, standing in Phase 7), **CourseWorkScreen**, **CourseDiscussionsScreen**, and the optional tabs **CourseAttendanceScreen**, **CourseProgressScreen**, **CourseBookmarksScreen**, **CourseCompletionScreen**.
Also **InboxScreen** and the **From Dal** card, because the News tab and the Inbox share one component.
- Overview widgets, built from the data of the other tabs. The Instructors widget uses the classlist, keeps only instructors and TAs (T11, D3).
- Layout: one layout for every course, stored in `settings` (D2). Tabs rearrange, hide, add.
- Content: `content/toc` (verified), with `Unread`, `Bookmarked`, `IsLocked`, dates. Locked and not-yet-open topics get the locked state. 160 topics must stay fast (U14): render modules lazily.
- Files: derived from file topics. Download with the session and ranges, resumable (T8). Name from the topic title. Needs `expo-file-system`.
- News: `news/` per course (verified), unread kept on the phone (D7). Org-level news for the From Dal card (T7).
- Work: dropbox plus quizzes, with status and feedback badges.
- Discussions: forums, topics, post counts, unread from `IsRead` (T5).
- Attendance and Class Progress: a WebView (decided). Bookmarks and Completion: from the table of contents (D9, T10).
- Header: term from the name, end date optional, banner image optional (T12).
Writes (U9): bookmark a topic and mark a topic complete are tested here, one item each, with the owner's yes.
- **Status (2026-12-15):** only the Inbox is built so far (the Course page is still a placeholder). The Inbox lists real announcements from the **pinned** courses (`announcementRepository`, `buildAnnouncements`, `useInboxData`), newest first, grouped by day. Read marks, notes and reminders are saved on the phone: a read mark is `item_state.done_at`, and `-1` means "set back to unread". With no mark, an announcement counts as unread only for 14 days. Seen on the emulator with the real Dal account (two real announcements, Mark as unread, kept after a restart). UNVERIFIED: an announcement posted in the last 14 days (none existed), the instructor "Pinned" tag (`IsPinned` is from Brightspace's documented API), HTML-only bodies, and the owner's pin (still lost on restart). **The Course page (2026-12-15):** tapping a current course opens `CourseScreen`: a back arrow, the code, a coloured heading with the name and term, and the tab strip (Overview, Content, Files, News, Work, Grades, Discussions). **News** is the same list as the Inbox (`AnnouncementList`, shared) for that one course, pinned or not. **Work** (`WorkList`, `workRepository`, `buildWorkItems`) lists the course's assignments and quizzes in groups (Overdue, Coming up, No due date, Finished) with filters (All, Assignments, Quizzes, To do, Submitted, Graded) and a status pill. Graded and submitted come the same way as on Today (posted grade, submissions call, then the web history page). A past-due quiz gets no status, because a student cannot read quiz attempts (T6). The phone's Done tick (set on Today) counts as finished. Seen on the emulator: the pinned course lists four assignments (three graded, one submitted Dec 4 through the web page). Offline, the list still shows (a submission date that only the web page gives is unknown then, so that row falls back to the phone's Done tick). UNVERIFIED: quizzes, overdue and to-do rows (none existed), a course with many assignments (U14, one submissions request per ungraded folder). Not built on this tab: opening an item (Phase 8), the Done tick, notes, View switch, Rearrange. **Grades** (`GradesList`, `gradesRepository`, `buildCourseGrades`) lists the course's grade items with weight and the student's value ("points / out of · percent", or Brightspace's displayed grade), a Feedback pill when a comment exists (the text is never kept), and a remembered **Censor mode** chip (`settings` key `censorMode`, `useCensorMode`) that hides values until tapped. Seen on the emulator with the real course: four items with weights, three values, one "Not graded", censor on and off, one value revealed by a tap, the setting saved in the database. UNVERIFIED: the Feedback pill (no item had feedback), items with only a displayed grade, a course with no weights. Not built: the standing, "what do I need", weight typing (Phase 7), opening an item (Phase 8). The other tabs say "not built yet". The page opens on News for now. Seen on the emulator: the pinned course shows its two announcements, a non-course offering shows "No announcements". Not built: the Overview widgets, the other tabs, the ⋯ menu (Edit details, Open in browser, Rearrange), the feedback bubble, the header image. Also not built: opening an announcement (Phase 8) and the "From Dal" card.
Tests: U9 (two writes), U14. Fake data removed from: course pages, Inbox. Done when: a real course opens, tabs rearrange, and the Inbox lists real announcements.

### Phase 6: Alerts, notifications and reminders
Screens: **NotificationsScreen**, **NotificationSettingsScreen**, **SystemNotifications** (what Android shows), **RemindersScreen**, the top bar bell and unread count.
- `seen_items` (what has already been shown) and a baseline check so a first run does not announce everything.
- Install `expo-notifications` (ask first). Nine channels (decision 0023). Permission flow on Android 13+ (U5). Scheduled local notifications for due soon, quiz opens, reminders. Exact-alarm behaviour tested.
- Background check using the result of Phase 3 for new grades, feedback and announcements. A grade never shows its value in a notification (decided).
- Quiet hours, daily summary, grouping, the five an hour cap, per-course mute.
- "Sign-in needed" notification, with the warn-before-it-ends alarm if Phase 3 found a session length.
- A tap opens the exact page. Notifications clear when the thing is dealt with.
- **Status (2026-12-15):** built and checked on the emulator (decision 0035): `expo-notifications`, the nine channels, the permission flow, due-soon alarms and reminders scheduled from Today, a test notification (debug Analytics page), the real Notification settings screen, and the background check for new announcements, grades and feedback with `seen_items` (baseline first, quiet hours, 5 an hour), the real Notifications list and bell count. On the emulator a forgotten announcement gave one notification and one list row, with no repeat. Not seen yet: a ringing reminder, a real due-soon alarm (nothing was due), a grade or feedback notification, and the check running from the background task by itself. Not built: daily summary, per-course mute, tap opens the exact page, Snooze/Mark done buttons, quiz-opens and content-opened alerts. After any `expo prebuild`, restore `android/app/build.gradle`, `android/app/proguard-rules.pro` and `android/app/src/debug/res/values/strings.xml` with `git checkout`, because prebuild overwrites them.
Tests: U5, plus a real new announcement or due date gives one notification and no repeats. Done when: that test passes for a week.

### Phase 7: Grades and GPA
Screens: **GradesScreen**, **CourseGradesScreen** (standing, "what do I need"), **GpaScreen**, **GradeCourseCard**.
- Grade values and weights (verified: weights are readable for courses with items). Comments (feedback) and release dates (verified).
- Standing, projected, and "what do I need for a target". Weights typed by hand only where Brightspace gives none.
- Check the maths against two syllabi by hand (U8) before trusting it.
- GPA: current standings, **a snapshot saved while each course is open** (D5), past terms typed by hand, credit hours typed by hand (`course_prefs.credit_hours`). What-if for this term.
- Censor mode, remembered, everywhere grades appear (decided).
Tests: U8. Done when: standing matches a syllabus by hand for two courses.

### Phase 8: Detail pages and viewers
Screens: **AssignmentDetailScreen**, **QuizDetailScreen**, **DiscussionTopicScreen**, **AnnouncementScreen**, **FileViewerScreen**, **TopicViewerScreen**, **DownloadsScreen**.
- Assignment: instructions, attachments, the student's own submission status and feedback (verified), rubric. Quiz: rules and the score from the grade (D6, T6).
- Discussion topic: posts and replies (T5). Reading marks posts read in Brightspace only after the write is tested and approved (U9, D8).
- Announcement: full text, links open in the phone's browser except Brightspace links (default).
- File viewer: PDF, images, video and text inside the app, Office files hand off to another app (decided). Choose the PDF viewer by a throwaway test of two options (U10). Video uses the range support (T8).
- Topic viewer: WebView for pages and scripts (D10, T9). Downloads screen: location, size, clear, the first-download question.
Tests: U9 (read a post), U10. Done when: a real assignment, quiz, discussion, announcement and file all open and read.

### Phase 9: Yours
Screens: **AppearanceScreen**, **OnboardingScreen**, **YourDataScreen**, **SearchScreen**, **FeedbackScreen**, **FeedbackModeScreen**, **AboutScreen**, **PrivacyScreen**, **LicensesScreen**, **ErrorScreen**.
- Appearance: theme, colours, text size, density, dates, motion, fonts (an open font file), row style. Stored in `settings`.
- Onboarding: sign-in, downloads, notifications, backup. One variant.
- Your data: **backup file through the share sheet and restore from a file** (D1), clean up, delete everything. Format versioned, with a check before restoring.
- Search: courses, assignments, announcements, files, notes, from the local cache. Local only (decided: no Brightspace search).
- Feedback: always a GitHub Issues form with the app and Android version. No email option (decided).
- Error screen with the last 20 errors, copied to feedback only if the person agrees.
- Privacy, Licenses (direct dependencies with a link to the full list), About with the version.
- Optional: OneDrive sync after U13.
Tests: backup, reinstall, restore works. Done when: that test passes.

### Phase 10: Ship it
Screens: **UpdateScreen**, **HomeScreenWidgets** (the real widgets), release process, accessibility pass.
- Updates: check GitHub releases, show what changed, download the APK, install (U11). Skip this version. Needs the "Install unknown apps" permission, asked once.
- Release pipeline: GitHub Actions on a tag builds the signed APK and publishes it (decision 0030). The signing key is a GitHub secret in a protected environment, tags are owner-only, the workflow never runs for forks, and the key is also backed up offline. Test with a throwaway tag.
- Widgets (U12): "Due soon" list first, then others. Solid and transparent options, and the real Android add flow.
- Accessibility and large-text pass on every screen (screen reader labels, contrast, touch targets). Reduce-motion respected.
- Performance and battery review. A real release build tested in airplane mode (no Metro).
- A written note from Dal IT (U15) and the privacy page updated.
Done when: a friend installs the APK, signs in as themself, and later updates it from the app.

---

## 7. Things the owner needs to do or decide
1. **Write to Dal IT** (U15): ask whether a personal read-only app that uses the student's own session, including a periodic "who am I" check to keep the session alive, is acceptable. Do this before friends install. I can draft it.
2. **Approve each package** when its phase starts (listed in section 5).
3. **Say yes to each write test** (U9): one item, one call, with the call named first.
4. **Compare two courses' grade weights with their syllabi** (U8).
5. **Keep the phone for the session-lifetime test** (U1 to U3) for a few days, signed in and charging overnight at least once.
6. Back up the signing key offline when it is created (Phase 10).

---

## 8. Risks

| Risk | Why | What we do |
|---|---|---|
| Dal objects to automated access, or to the keep-alive | Policy 4.3.1.13 could be read that way. | U15. The keep-alive is a switch and can be removed. |
| Android does not run background checks on time | Doze, battery saver, OEM limits (Samsung is strict). | Phase 3 measures it first. Notifications say they can be late. |
| Session expires while idle and MFA is needed | Brightspace sends no warning. | Warn before it ends if the length is known, and the "sign-in needed" notification. |
| Past terms cannot be read | Brightspace returns 403 for finished courses. | Snapshots while open, plus hand entry. Past tab is a list only. |
| A write goes wrong on the real school record | Four writes allowed. | One item first, the owner's yes, confirm in the web page, and a "this is what will be sent" line. |
| The Brightspace API changes | It is not ours. | Zod validation shows "format changed" instead of crashing, and the findings doc names the version used. |
| Signing key leaks | Public repo. | GitHub secret in a protected environment, owner-only tags, offline backup. |
| The scope is large | 43 screens and components. | Thin phases, each ending in something real. The order can change. |

---

## 9. Coverage: every screen and where it is built
Pass 3 checks this list against the viewer. A name here appears in the phase named.

| Screen or component | Phase |
|---|---|
| MainTopBar | 2 (bell count in 6) |
| OfflineNotice | 1 (exists), used everywhere |
| ProfileScreen | 2 |
| NotificationSettingsScreen | 6 |
| AppearanceScreen | 9 |
| AboutScreen | 9 |
| CoursesScreen | 2 |
| NotificationsScreen | 6 |
| TodayScreen | 4 |
| CalendarScreen | 4 |
| GradesScreen | 7 |
| InboxScreen | 5 |
| CourseScreen | 5 |
| CourseContentScreen | 5 |
| CourseFilesScreen | 5 |
| CourseNewsScreen | 5 |
| CourseGradesScreen | 5 (read) and 7 (standing) |
| RemindersScreen | 6 (stored in 4) |
| DownloadsScreen | 8 |
| FeedbackModeScreen | 9 |
| CourseWorkScreen | 5 |
| CourseDiscussionsScreen | 5 |
| AssignmentDetailScreen | 8 |
| QuizDetailScreen | 8 |
| DiscussionTopicScreen | 8 |
| AnnouncementScreen | 8 |
| OnboardingScreen | 9 |
| FileViewerScreen | 8 |
| TopicViewerScreen | 8 |
| YourDataScreen | 9 |
| SystemNotifications | 6 |
| CourseAttendanceScreen | 5 |
| CourseProgressScreen | 5 |
| CourseBookmarksScreen | 5 |
| CourseCompletionScreen | 5 |
| ErrorScreen | 9 |
| UpdateScreen | 10 |
| SearchScreen | 9 |
| GpaScreen | 7 |
| HomeScreenWidgets | 10 |
| LicensesScreen | 9 |
| PrivacyScreen | 9 |
| FeedbackScreen | 9 |
| LoginScreen | 2 |
| SessionCheckScreen | 2 |
| Course colour sheet, Edit details | 2 |
| Design system page (notifications, colours, rows) | used by 2 to 10 |

Not designed, not planned: **calendar sync to the phone's own calendar** (roadmap phase 3, decided after Phase 4, U16), the **iCal feed** (off, left alone), **OCR of syllabi** (a later idea), and **institution surveys and Student Supports** (only the news is covered).

---

## 10. Pass log

**Pass 1 (inventory).** Read the screen list and every notes block in the viewer. Found 43 screens and components, 45 "Open questions" and
about 30 "untested" or "not yet" lines. All questions got a decision (section 2) or a test (section 5).

**Pass 2 (cross-check).** Read the roadmap, `brightspace-gaps.md`, `open-questions.md`, `build-order.md`, decisions 0023 and 0024 and the code.
Found and fixed:
- The Past tab could not work with the current call (T2). Added to Phase 2, with D4 and D5.
- The instructors widget promised email, which Brightspace does not give (T11). D3.
- Announcements have no read state, so "mark announcements read" cannot be a write (T7). D7.
- Quiz attempts cannot be listed (T6). D6.
- The Google Drive backup contradicted the owner's Microsoft account (D1).
- "Calendar sync" was in the roadmap but in no design. Listed as undecided (U16).
- The roadmap's "Notifications" and "Phase 3 session test" had no home: Phases 3 and 6.
- `open-questions.md` still listed answered items. Updated.
- The AGENTS.md safety rule says "read-only unless approved". The four writes are approved by decision 0030. AGENTS.md is updated to point to it.

**Pass 3 (coverage and gaps).** A script compared every screen name in the viewer with section 9, and every "untested" line with a test in
section 5. All 43 names in the viewer are in section 9 (checked 2026-12-10, none missing), and every "untested" line has a test in section 5 or a result in section 3.

## Syllabus reader (debug spike, 2026-12-16)
Why: Brightspace's assignment "available from" date is a release date, not the date a professor assigned the work (two CSCI 8892 assignments share Nov 1). The syllabus is usually the source of truth, so we test whether it can be read on the phone before building on it.

Built, debug builds only (Profile → "Syllabus reader (debug)", shown when `__DEV__`): `src/screens/SyllabusDebugScreen.tsx` picks a course PDF, `pdfjs-dist` (already in the PDF viewer page, no new dependency) extracts the text in a hidden web view, `src/syllabus/parseSyllabusDates.ts` finds dated lines and `src/syllabus/matchSyllabusToItems.ts` compares them with the course's Brightspace assignments and quizzes. Nothing is saved or sent.

First result (CSCI 8892, F26 syllabus, text-layer PDF): 158 lines read, 13 with dates, all 4 assignments matched and all 4 due dates agree with Brightspace. This syllabus lists only due dates, so it cannot give the assigned date for these items. Not yet tried: other courses, syllabi with assigned dates, scanned PDFs (would need OCR, a new native dependency, ask first), Word and web page syllabi.

Next, only if the spike looks good across more courses: a review screen to confirm matches, save confirmed dates in sqlite, and use them ahead of Brightspace's start date for the Google Tasks scheduled day.


## Phase 10 progress and later checks (2026-12-16)
- Built: release workflow and signing (`.github/workflows/release.yml`, `android/app/build.gradle`, guide `docs/guides/releasing.md`), the Update screen with in-app install, and the **Due soon** home screen widget; see decision 0037. Update screen tested on the emulator against GitHub (no releases yet: "up to date"); the widget was added from the Android picker; with a test snapshot it draws the due list and the notifications summary, and tapping a circle ticked the item (saved in the database, next row moved up). **Not tested:** a real signed build, a real download and install, and the owner's secrets setup. First real test: push a `v1.0.1-beta.1` tag after the guide's steps.
- Backup, Search and optional tabs filled in: see decision 0038. Onboarding was read, not changed.
- Data check on the owner's 11 real courses: many quizzes have only start and end dates (now shown on Today by their end date); assignments with no due date have no end date either (left out, correct); no discussion topic has a due date; no topic is bookmarked.
- Still the owner's: session-lifetime tests U1 to U3 with the debug tests; notifications verification is deferred; the Dal IT note (U15) is not written; accessibility pass and the other widgets are not done.
- Today no longer shows the Offline pill while it is still updating: the pill needs a request to have actually failed (`useTodayData`).

## Grading schemes (2026-12-16)
Built: several grading schemes per course, read from the syllabus and checked by the person (decision 0040). Scheme tabs and Edit on the Course Grades tab, `GradeSchemeScreen`, "Scheme: name" label on the Grades screen and course cards, GPA uses the chosen scheme. Seen on the emulator with CSCI 8892: Read the syllabus found the four parts (25/25/15/35), Add all linked them to the Brightspace items (including the reordered "Draft Slides & Outline"), standing became 83% (82.8% by hand) and "what do I need" used the remaining 35%. Fixed while testing: the invisible reader no longer takes layout space, Save sits above the 3-button bar, added suggestions are hidden so Add all cannot duplicate. Not tested yet: a second scheme and tab swapping, a dropped part ("Not counted"), Grades-screen GPA with a scheme, a scanned PDF.
