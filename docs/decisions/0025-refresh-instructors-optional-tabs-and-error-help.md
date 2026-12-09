# 0025: Refreshing, instructors, optional course tabs, and error help

Date: 2026-12-09. Status: accepted as designs. None of this is built yet. It follows decisions 0017, 0018 and 0023.

## Decisions
- **Every list says how fresh it is and can be refreshed.** A small line at the top says "Updated 12 min ago" (the last successful fetch),
  and **pulling down** on a list, or pressing its arrow, checks at once. A refresh that fails keeps the saved data and says so for a few
  seconds. The app also checks when it opens, and in the background at a rate the owner chooses in Notification settings (every 15 or
  30 minutes, every hour, or only when the app is opened, with a Wi-Fi only switch).
- **Instructors are on the course page.** An Overview widget lists each instructor and teaching assistant (never classmates) with an Email
  button that opens the phone's email app with the address and the course code as the subject (a `mailto:` link). The app sends nothing. The
  name also shows in the course header and on each course card. Office hours are not in Brightspace, so the owner can note them on the
  phone.
- **Four optional course tabs**, hidden until added with + Tab (Rearrange this page): **Attendance**, **Progress** (Brightspace's Class
  Progress), **Bookmarks** (Brightspace's and the owner's own) and **Completion** (required topics done). Their data is partly untested
  (see each screen's notes).
- **An error help page** (`ErrorScreen`) for anything unexpected: a calm message, an error code, Try again, **Copy details**, Send feedback
  and Go to Today, with a "What is in the details?" that shows the exact text. The details never contain the person's name, grades, course
  names, page addresses or sign-in data. A card version shows inside a screen when only one part failed.

## Still open
- Whether the freshness line always shows or only when data is a few minutes old, and one time for the app or one per screen.
- Reading the class list to find instructors is untested. It answers for a student, and the app must keep only instructors and teaching
  assistants and drop everyone else.
- Whether the app keeps a small log of recent errors to attach to feedback (on the phone only).

## Where to see it
`docs/design/index.html`: pull down on any list, the design system page (Freshness and refresh), `CourseScreen` (Instructors),
`screens/course/` (the four tabs), `ErrorScreen`, and `NotificationSettingsScreen` (Checking for new things).
