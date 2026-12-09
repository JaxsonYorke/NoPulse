# 0017: Detail pages for course work, and the course data rules

Date: 2026-12-01. Status: accepted as designs. None of this is built yet. It follows the Brightspace gap check (`plans/brightspace-gaps.md`).

## Decisions
- **Detail pages** for the things a course holds: `AssignmentDetailScreen` (instructions, files, your submission, feedback, rubric),
  `QuizDetailScreen` (opening and closing, time limit, attempts, results), `DiscussionTopicScreen` (threads and posts, reading only) and
  `AnnouncementScreen` (the full text). The app only reads Brightspace, so anything that hands work in, takes a quiz or posts opens
  Brightspace in the browser.
- **Two more course tabs**: **Work** (assignments and quizzes, with status badges) and **Discussions**. The course tabs are now Overview,
  Content, Work, Discussions, Files, News and Grades, and each can still be moved or hidden (decision 0014).
- **Badges first.** Quiz facts (time limit, attempts, opens on) and assignment facts (due, status, weight, file types) are badges on the
  list rows, and the full detail is on the page.
- **Feedback badge on a grade.** It opens the instructor's comment in a sheet, with a button to open the whole assignment page.
- **Locked content** shows a lock and when it opens ("Opens Dec 5"), on a topic or a whole module.
- **Course links** (the course evaluation and links the instructor added) are an Overview widget, "Course links". They open in the browser.
- **Syllabus button** in the course header. The app looks through the course for a file or page that looks like a syllabus (or a course
  outline) and proposes it, the owner can choose any topic or paste a web address instead, and the link is kept on the phone for that course.
- **The calendar** is the calendar view on Today. There is no separate calendar screen.
- **University announcements and Student Supports** are a special card at the top of the Inbox ("From Dal"), with a chip for them.
- **Students only.** The app is for students. Enrolments where the person is not a student (for example a teaching assistant) are left out.
- **Course header data.** The term is read out of the course name. An end date is shown only when Brightspace gives one (usually it does not).
  A combined course shows both of its codes.

## Still open
- Whether assignments and quizzes are better as one Work tab, two tabs, or only reached from Today and Content.
- How the syllabus search ranks its guesses, and whether the first obvious match should be linked without asking.
- Whether feedback should respect Censor mode.

## Where to see it
`docs/design/index.html`: `screens/course/` (all the course pages), `InboxScreen`, `GradesScreen`.
