# 0014: The app is configurable, starting with the course page

Date: 2026-12-01. Status: accepted as a design principle. Only designed so far, not built.

## Why
The owner's main complaint about Brightspace Pulse is that the UI is bad and there are no options: you cannot choose what you
see or where it is. Making the content configurable is meant to be a major idea of the whole app, not a setting on one screen.

## Decisions
- Screens are built from **pieces the owner can arrange**: the order of tabs, and the lists ("widgets") shown on a page.
- There is one **Rearrange mode**, started from a screen's ⋯ menu. In it, tabs can be moved or hidden and widgets can be
  moved, removed, or added from a sheet that comes up from the bottom. **Done** leaves the mode, **Reset** restores the default.
- The default layout stays sensible, so nothing has to be configured to use the app.
- The choices are kept **on the phone** (local database), like course colours and done marks.
- The course page (`CourseScreen`) is the first design to show it. The same idea is meant for Today, Courses, Grades and Inbox.
- Announcements come first on the course Overview by default.

## Still open
- One layout for every course, or a layout per course (with "use for all my courses")?
- How far it goes on the other screens, and whether widgets get settings of their own (for example how many items they show).
- How move mode starts on the phone (the menu only, or also a long press) and drag and drop versus arrows.

## Where to see it
`docs/design/index.html`, screens, course, `CourseScreen`, then the ⋯ menu and Rearrange this page.
