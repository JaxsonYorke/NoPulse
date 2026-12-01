# 0019: An onboarding walk-through, and options for how list rows look

Date: 2026-12-01. Status: accepted as designs. None of this is built yet. It follows decisions 0014 and 0018.

## Decisions
- **An onboarding walk-through** for a first-time user, so the app is set up the way they like before use. It opens after the first sign-in
  and again from **Profile, Set up the app again**. It can be skipped at any step.
  - Variant A: eight guided pages (welcome, theme and colours, text and lists, layout, downloads, alerts, privacy, all set).
  - Variant B: a checklist of the real settings pages, each opened and ticked off.
  - Every choice in it is the same choice the real settings pages have, so nothing is decided twice.
- **List rows can be drawn in several styles.** The design system has a "List rows" section with six (lines, inset lines, cards, soft tiles,
  accent edge, airy), and a switch that restyles every list in the viewer. It also shows other designs for particular uses (a due item, an
  announcement, a file, a grade, a course, a reminder, a discussion post). The choice is meant to become an app setting, offered in the
  onboarding and on the Appearance page.
- **Smaller changes:** the Inbox's "From Dal" is a thin one-line banner with a "New" tag, the feedback how-it-works popup has a close button
  in the corner and just "Write it myself" and "Start", and the floating feedback pill may wrap onto two lines.

## Still open
- Which list style is the default, and which of the specific designs replace the plain row.
- Variant A or B of the onboarding (or A the first time and B from Profile).
- Whether the first-time version also says plainly that the app is unofficial and where the data goes.

## Where to see it
`docs/design/index.html`: `OnboardingScreen`, and the design system page, List rows.
