# 0018: Nested sections, a View button on every layout choice, and arranging a tab

Date: 2026-12-01. Status: accepted as designs. None of this is built yet. It follows decisions 0014, 0016 and 0017.

## Decisions
- **Course content can nest to any depth.** Sections can hold sections. In the sliding-strip and picker views, each level adds another strip
  or picker bar below the one above, "down and down".
- **What is open on arrival.** The first section is chosen at every level, **unless you already chose in this visit** to the course, and
  then it stays where you left it. Choosing a section sends the levels below it back to their first section. A new visit forgets it.
- **Every course tab that has more than one layout gets a View button** (Content, Work, Discussions, Files, News, Grades). It switches the
  layout in the app at any time and the choice is kept on the phone. The main screens (Today, Courses, Grades, Inbox, Notifications) are to
  get the same button when they are built.
- **A tab can be arranged.** On the Work tab the ⋯ menu has Rearrange this page: the filters move left and right or hide, and the groups
  move up and down, hide or come back. It uses the same mode as the course page (decision 0014) and is meant to be one shared piece for every
  tab.
- **The feedback bubble is on the course pages too**, in the course header next to the ⋯ menu, and on the detail pages (assignment, quiz,
  announcement). It opens the same point-at-it flow as the main screens (decision 0015, 0016).

## Still open
- How long "the same visit" lasts: until the app closes, or a set time after leaving the course.
- Whether the View choice is one setting for the whole app or per screen or per course.
- Where the feedback bubble goes on the other pushed pages (Profile, Notifications).

## Where to see it
`docs/design/index.html`: `screens/course/` (all the tabs and detail pages).
