# 0013: Choices made while reviewing the first designs

Date: 2026-11-30. Status: accepted as designs. None of this is built yet. It settles the "not decided yet" items in
decision 0011.

## Decisions
- **The bell shows the number** of unread notifications (capped at 99+), not just a dot.
- **Offline is a floating pill** with a **Retry** button on it, shown under the top bar. The black bar is gone. A soft strip
  above the top bar stays in the viewer as an alternative.
- **The first screen after install is a welcome screen** with a "Sign in with Dal" button, not a straight jump to Dal's
  sign-in page. It says the app is unofficial and that the password is never seen.
- **Courses layout (cards or a compact list) is a setting** in a ⋯ menu, not two variants. The same menu sorts the list.
- **Settings are rows that open their own pages** (Notifications, Appearance, About), under the profile header.
- **Grades stay hidden until opened** in notifications, and the Grades screen has a **Censor mode** that hides percentages,
  letters and scores until one is tapped.
- **Course colours can be chosen**, and a course always shows its number (SMPL 3101). Colours are kept on the phone.
- **Personal notes, reminders and "mark as unread"** on rows, kept on the phone only. Nothing is written to Brightspace.
- **Weights come from Brightspace** (probed: a student can read them for every grade item that exists). Hand entry stays only
  for items with no weight.
- **Today has three views:** list, timeline and calendar. Groups in the list collapse.
- **Inbox has two kinds of pin:** the instructor's (from Brightspace) and the owner's own (on the phone).
- **Colours:** Dal's gold and charcoal, with a soft charcoal dark mode (see decision 0012 for the icon library).

## Still open
- Which app icon concept (four drafts are in the viewer, all "Dal" lettering with a rising sun (the direction the owner chose); using Dal's real logo needs Dal's brand permission), and the animation when a grade is opened.
- The compact versus big Profile header, the strip versus pill if the owner changes their mind.
- Whether the reminders can be scheduled on the phone without extra permissions (the Expo notifications module is not added).

## Where to see it
`docs/design/index.html`. The owner's comments and my replies are in its Comments page.
