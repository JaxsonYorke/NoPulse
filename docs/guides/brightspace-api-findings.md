# Brightspace API findings (Dal)

What the API actually does at Dal, tested on 2026-11-30. These are facts from a real run, not
documentation. Update this file when something is learned or turns out to be wrong.

## How it was tested
- A desktop browser signed in to `dal.brightspace.com` (MFA done by the owner).
- Read-only `GET` requests from the page, so only the session cookies were sent. No bearer token and
  no XSRF header.
- Low rate: one request at a time, with a short pause. Only counts and field names were recorded.
- This was NOT the Android WebView or React Native `fetch`. See "Not verified" below.

## Versions
`GET /d2l/api/versions/` needs no sign-in. At Dal it reports `lp` 1.64 and `le` 1.100 (among others).
Use those: `/d2l/api/lp/1.64/...` and `/d2l/api/le/1.100/...`.

## Calls that worked with the session alone (HTTP 200)
| Call | What it gives |
|---|---|
| `lp/1.64/users/whoami` | Who is signed in |
| `lp/1.64/enrollments/myenrollments/` | Every org unit the user is in (see below) |
| `le/1.100/{orgUnitId}/grades/values/myGradeValues/` | The user's grades in a course |
| `le/1.100/{orgUnitId}/news/` | Course announcements |
| `le/1.100/{orgUnitId}/content/toc` | Course content tree (modules and topics) |
| `le/1.100/{orgUnitId}/dropbox/folders/` | Assignment folders, with due dates |
| `le/1.100/{orgUnitId}/quizzes/` | Quizzes, with due dates |
| `le/1.100/{orgUnitId}/calendar/events/` | Calendar events for one course |

Without a session, `whoami` returns 403.

## Calls that did not work
- `le/1.100/notifications/instant/` returned 404.
- Cross-course calendar calls (`calendar/events/myEvents/` and `calendar/events/user/`) returned 400 with
  every parameter combination tried. Per-course `calendar/events/` works, so loop over courses for now.

## Things to know
- `myenrollments` returned 89 items in one page (it ignored `pageSize` and reported no more pages). Only
  some are real current courses: 31 course offerings, 55 groups, 2 templates, 1 organization. Of the
  course offerings, 11 were active and accessible. Filter on `OrgUnit.Type.Code === 'Course Offering'`,
  `Access.IsActive` and `Access.CanAccess`.
- Due dates are scattered, which is why Pulse feels thin. Across the 11 active courses: 40 calendar
  events (in 5 courses), 8 assignment folders with due dates, 9 quizzes with due dates, and 0 content
  topics with due dates. A real "Today" screen has to merge calendar, dropbox and quizzes (checking
  discussions and checklists is still to do) and remove duplicates.
- Grades came back for 6 of the 11 courses (the rest returned an empty list).

## Grade weights (probed 2026-11-30)
`GET /d2l/api/le/1.100/{orgUnitId}/grades/` (grade items) was called once for each of the 11 active courses, 500 ms apart.
All answered 200. Seven courses had grade items (1 to 11 each) and every item in them had a non-null `Weight` and, with one
exception, `MaxPoints`. The other four courses had no grade items yet. So a student **can** read weights, and the
"enter weights by hand" idea in the Grades design is only a fallback for items that have none. Only counts were recorded.

## iCal calendar feed
Dal offers it: Calendar, Settings, "Enable Calendar Feeds" (a private address for an iCal feed). It is off
by default and was left off. Because it only carries calendar events and profs rarely add them, it is a
minor extra, not the foundation. If it is ever turned on, treat the feed URL like a password.

## Not verified yet
- Whether React Native `fetch` shares cookies with the Android WebView (needs a real device).
- Whether Microsoft sign-in with MFA works inside a WebView at Dal.
- How long a session lasts, and when MFA is asked again.
- Any `POST` or other write, and whether those need an XSRF token. Not tested on purpose (read-only rule).

## Third round, 2026-12-01 (a read-only gap check)
Read-only again: only `GET` requests and page loads, a few per course, spaced out. Only field names, counts and statuses were recorded.
No course names, ids, titles, grades or people.

What every course has in its navigation bar: Content, Discussions, Assignments, Quizzes, Grades, Calendar, Class Progress, Attendance, a
course-evaluation link (an external link), and sometimes Announcements and extra links the instructor added (placement results, pay
information, schedules). The home page also has institution-wide announcements ("Brightspace News"), a Student Supports widget and
surveys. The course home shows Announcements and an Updates widget.

| Call | Result |
|---|---|
| `le/1.100/{id}/content/toc` | 200. Each topic has **`Unread`**, `Bookmarked`, `IsLocked`, `IsHidden`, `StartDateTime`, `EndDateTime`, `CompletionType`, `ActivityType` (values seen: 1, 2, 4), `Url`, `ToolId`, `GradeItemId`, `LastModifiedDate`. `TopicType` was missing (every topic had `ActivityType` instead). One course had 160 topics. |
| `le/1.100/{id}/content/root/` | 200. Modules with `Structure`, `ModuleDueDate`, `ModuleStartDate`, `ModuleEndDate`, `IsLocked`, `IsHidden`. |
| `le/1.100/{id}/grades/values/myGradeValues/` | 200. Each grade has **`Comments`** (the instructor's written feedback), `PrivateComments`, `ReleasedDate`, `DisplayedGrade`, `PointsNumerator`, `PointsDenominator`, `WeightedNumerator`, `WeightedDenominator`. |
| `le/1.100/{id}/dropbox/folders/` | 200. **Verified 2026-12-16 (CSCI 8892, 4 folders): each folder has `Availability { StartDate, EndDate }`, and `Availability.StartDate` is the day the folder opened to the student, e.g. Sep 13 for a Oct 3 due date. `EndDate` equalled `DueDate` on all four. Times are UTC, so a late-evening due time is the next day in UTC and the same day in Halifax.** Each folder has `CustomInstructions`, `Attachments`, `SubmissionType`, `AllowableFileType`, `DueDate`, `Assessment` (with `Rubrics`), `UnreadFiles`, `TotalUsersWithFeedback`. |
| `le/1.100/{id}/dropbox/folders/{folderId}/submissions/` | 200 for a student, and returned **the student's own submission**: `Status`, `Feedback`, `Submissions`, `CompletionDate`. |
| `le/1.100/{id}/quizzes/` | 200. `AttemptsAllowed`, `SubmissionTimeLimit`, `SubmissionGracePeriod`, `StartDate`, `EndDate`, `DueDate`, `Instructions`. |
| `le/1.100/{id}/discussions/forums/` | 200. `Name`, `Description`, `IsLocked`, `IsHidden`, `StartDate`, `EndDate`, `PostStartDate`, `PostEndDate`. The discussions page also lists threads, posts, unread and the last post per topic. |
| `le/1.100/{id}/classlist/` | 200 (the content was not read: it holds other people's names). |
| `lp/1.64/enrollments/myenrollments/` | Each item has `OrgUnit` (`Id`, `Name`, `Code`, `HomeUrl`, **`ImageUrl`**), `Access` (`IsActive`, `StartDate`, `EndDate`, `CanAccess`, **`ClasslistRoleName`**, `LISRoles`, `LastAccessed`) and `PinDate`. Only **1 of 11** items had an `EndDate`. No term name field: the term is in the course name. |
| `lp/1.64/courses/{id}` | **403** for a student. |
| `lp/1.64/profile/myProfile` | 200, but it holds addresses, phone numbers and more. The app must not read it. `.../image` was 404 (no picture), so initials stay the fallback. |
| `le/1.100/notifications/instant/` | 404. `lp/1.64/feed/` 200 (empty). |

What this changes:
- **Brightspace does flag new content topics** (`Unread`), so "New in Content" does not have to be worked out from what was last seen.
- **The course end date is rarely there**, and the term has to be read out of the course name. Courses can be combined (two course codes in one name).
- **Grade feedback and assignment status and feedback are readable**, so the app can show them.
- Some enrolments may not be as a student (`ClasslistRoleName`). The app is for students only, so it keeps the enrolments where the role is a
  student and leaves the rest out (decision 0017).
- **`OrgUnit.Code` is not the course code people use.** It is a registration number plus a term code (for example `10763.202510`). The
  name has the real one: `CSCI1110 - Intro to Computer Science (Sec 1 & 2) - 2024/2025 Fall`. `src/utils/parseCourseName.ts` looks for four letters
  and four digits (`CSCI1110` or `CSCI 1110`) **anywhere** in the name, since not every course follows the format above. The section
  and the "2024/2025 Fall" term are optional extras: with no term the term is blank, and a name with no code is shown whole.
  Summer terms are an unverified guess (placed in the second year of the academic year).

## Fourth round, 2026-12-10 (answers to the "untested" list in the designs)
Read-only again, from the owner's signed-in desktop Chrome, one request at a time about 700 ms apart, about 60 requests in all. Only counts,
field names, statuses and content types were recorded. Nothing personal was read, kept or written.

| Question | Answer |
|---|---|
| Role wording | Every enrolment's `ClasslistRoleName` was **`Student`** (the filter in `courseRepository` matches). |
| Past courses | `myenrollments` without filters returned 20 older course offerings with **`CanAccess` false**, `IsActive` true, an `EndDate` in the past and the term in the name. The app's current call (`canAccess=true`) hides them, so the **Past tab needs the unfiltered call**. Their grades return **403** and their final-grade call 400: **past terms' grades cannot be read from Brightspace**, so GPA over past terms has to come from what the app saved while the course was open, or be typed by hand. |
| Current-term courses | Only 1 of the 11 accessible offerings had a term in its name. The rest are non-course offerings (no code, no term, no end date). Of 31 offerings, 21 had a code like `ABCD1234`. 21 had the term pattern. |
| Time zone | `lp/1.64/organization/info` gives `TimeZone` **`America/Halifax`** (and `Identifier`, `Name`). Times are UTC. Convert for display. |
| Terms and summer | Names use an academic year: `2026/2027 Fall` is Fall 2026. `2025/2026 Summer` exists, which fits "Summer is in the second year". Treat the summer rule as confirmed by pattern, not by a calendar. |
| Discussions | `forums/{f}/topics/` 200. The thread calls (`.../threads/`) are 404, but **`.../topics/{t}/posts/` returns every post**: `PostId`, `ThreadId`, `ParentPostId`, `IsRead` (per student), `Message` (HTML), `DatePosted`, `PostingUserDisplayName`, attachments, `ReplyPostIds`. A thread is a post with no parent. Unread counts come from `IsRead`. Group restrictions return 403. |
| Quiz attempts | `quizzes/{id}/attempts/` is **403** for a student. Results have to come from the grade value. The quiz list has a `Password` field: never read or store it. |
| Announcement read state | Announcements (`news/`) have **no read or unread field**. "Unread" for announcements can only be kept on the phone. The org-level news at the **Organization** org unit works (19 items), so the "From Dal" card has a source. |
| Content | `content/toc` had 161 topics: 101 files, 60 links (56 external, 3 inside Brightspace). File types by link: pdf 44, html 50, docx 8, pptx 2, xlsx 2, png 4, mp4 4. Every topic had the same `CompletionType` (2) and `Unread` was true on 159. |
| Downloads | A file `GET` with the session works and **supports ranges** (`206`, `Accept-Ranges: bytes`) for pdf, docx, mp4 and png, with correct content types and a length. There was **no `Content-Disposition`**, so the file name comes from the topic title. Resumable downloads and video streaming are possible. |
| Page topics | An html topic is a **full HTML document with scripts** (7 kB, 18 scripts in the sample). Show it in a WebView with the session, not as drawn text. `content/topics/{id}` gives `OpenAsExternalResource`, `TopicType`, `Url`, `GradeItemId`. |
| Completion and bookmarks | `content/completions/`, `.../completion`, `.../mycompletions/` and `content/bookmarks/` are 400 or 404. The only read is the `Bookmarked` flag and `CompletionType` in the table of contents. The write calls for completing or bookmarking are **not tested** (writes need the owner's yes for one item). |
| Banner image | An enrolment's `ImageUrl` loads with the session (200, `image/jpeg`). |
| Instructors | `le/1.100/{id}/classlist/` returns every member with `RoleId` and `ClasslistRoleDisplayName` (`Instructor`, `Student`, `TA Full` seen), pronouns and when they were last online. The **`Email` field was empty for all 12**, so the Instructors widget **cannot offer an email address**. It can name the instructors and TAs, and send the person to Brightspace's own email tool in the web view. The app must keep only the instructors' and TAs' names, never the rest of the list (policy 4.3.1.17), and never their last-online times. |
| Still no answer | The cross-course calendar call (400, tried before). The app loops over courses. |

## Dal's Acceptable Use Policy (read 2026-12-10, version approved 2024-11-26)
It says nothing about scripts, bots, scraping or third-party apps. Clauses the app should respect:
- **4.3.1.3** use Dalhousie services only for Dalhousie business (a student's own coursework is that).
- **4.3.1.6** never reveal your password or let others use your account. The app keeps everything on the owner's phone, and each friend signs in as themself.
- **4.3.1.10 and 4.3.1.15** no disruption or denial of service. Hence the low request rate and the queue.
- **4.3.1.13** "circumventing user authentication or security". The keep-alive check (decision 0024) is the one thing a reader could call this, because it
  stops the idle timeout. **Risk, not a ruling.** Plan: ask Dal IT, in writing, before the app is given to friends.
- **4.3.1.17** do not pass on lists of members. The app never reads the class list, and the author names in discussions stay on the phone.

## Session cookies (2026-12-14, names and expiry only, read in the app on the emulator after a normal sign-in)
- Brightspace (`dal.brightspace.com`): `d2lSessionVal`, `d2lSecureSessionVal`, `d2lSameSiteCanaryA`, `d2lSameSiteCanaryB`. **All four are session cookies** (no expiry date), so Android may drop them when the app's process ends unless they are written to disk. A cookie flush after sign-in was added for this (decision 0024 test item 4).
- Microsoft (`login.microsoftonline.com`): `ESTSAUTHPERSISTENT` has an expiry about 90 days out (a persistent sign-in), `ESTSAUTH`, `ESTSAUTHLIGHT` and `SignInStateCookie` are session cookies, and a few others (`buid`, `fpc`, `CCState`) last weeks to a year. A Brightspace session that ended may therefore be renewable through Microsoft without a new MFA, until `ESTSAUTHPERSISTENT` ends. Not yet tested.
- The session length itself (U1, U2) is not measured yet.
