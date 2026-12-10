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
| `le/1.100/{id}/dropbox/folders/` | 200. Each folder has `CustomInstructions`, `Attachments`, `SubmissionType`, `AllowableFileType`, `DueDate`, `Assessment` (with `Rubrics`), `UnreadFiles`, `TotalUsersWithFeedback`. |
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
