# Gaps between Brightspace and the app

Written 2026-12-01 after a read-only look at Brightspace (see `guides/brightspace-api-findings.md`, third round). This lists what Brightspace has
that the designs do not cover yet. It is a list to choose from, not a plan.

## What the designs already cover
Today (due items), Courses, the course pages (overview, content, files, news, grades), Grades, Inbox (announcements), notifications,
reminders, downloads, profile, settings, feedback.

## Status after the owner's replies (2026-12-01)
Assignment, quiz, discussion and announcement pages, the Work and Discussions tabs, feedback badges, locked content, course links, a syllabus
button and a From Dal card in the Inbox are designed (decision 0017). The calendar is the calendar view on Today. The app is for students
only. The header data gap is fixed in the design: the term comes from the name and the end date is optional. Attendance, Class Progress, bookmarks and completion are optional course tabs, and instructors are an Overview widget (decision 0025).
Still open below: the banner image.

## Gaps, most useful first
1. **Assignment detail.** Instructions, attachments, due date, the student's own **submission status**, the instructor's **feedback** and the
   rubric are all readable. Today only opens the web view. A new-feedback notification would come from this.
2. **Grade feedback.** Each grade carries the instructor's written comment and the date it was released. The Grades screens show a score
   only.
3. **Discussions.** A tool in every course. Topics, threads, unread counts. Nothing in the app opens them (only due discussions show on Today).
4. **Quiz detail.** Time limit, attempts allowed, open and close dates, grace period, and results. Quizzes open in the web view.
5. **A calendar screen.** Brightspace has a calendar. The design has a calendar view on Today but no full calendar, and the screen map does
   not include one yet.
6. **Locked and not-yet-open content.** Topics and modules can be locked or open on a date. The Content tab design has no locked state
   ("opens Dec 5") and no completion marks.
7. **Course links.** Instructors add links to each course (schedules, results, a course evaluation link). There is no place for them. An
   overview widget, "Course links", would hold them. The **course evaluation** link at the end of term is easy to miss, so it suits a reminder.
8. **Real data for the course header.** The end date is usually missing and the term is only in the course name, so the header line "Fall
   2026 · ends Dec 18" needs a fallback. Cross-listed courses have two codes in one name.
9. **Role.** Some enrolments may be as a teaching assistant or another role. Those courses have different tools, so the app needs to know
   the role and not assume a student.
10. **Institution news and supports.** The Brightspace home page has university-wide announcements, surveys and a Student Supports widget.
    The Inbox only covers course announcements.
11. **Attendance and Class Progress.** Tools in every course, with no API found. Probably a web view link for now.
12. **Bookmarks and completion.** Content topics can be bookmarked and have a completion type. Showing them is read-only.
13. **Course banner image.** `ImageUrl` could replace the flat colour in the course header, if wanted.

## Things to leave alone on purpose
- **The profile** (`myProfile`): it holds personal details the app never needs. Only `whoami` is used.
- **Writing anything** (submitting, posting, marking complete). The app is read-only unless the owner approves a specific write.
- **Brightspace's course pins** (decision 0016).
