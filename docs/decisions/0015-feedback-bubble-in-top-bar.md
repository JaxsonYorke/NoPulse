# 0015: A feedback bubble next to the profile picture

Date: 2026-12-01. Status: built (2026-12-15), see the end of this note. It adds to decision 0011 and does not replace it.

## Decision
The top bar of the four main screens gets a small **speech bubble button** right next to the profile picture. It opens
`FeedbackScreen`, which sends the owner's friends to the project's GitHub Issues on a ready-made form. Feedback is meant to be
very easy to give, so it is one tap from every main screen. Profile and About also keep a "Send feedback" row.

Pushed screens (with a back arrow) do not show the bubble.

## Reasons
- It is the owner's choice (2026-12-01): a row inside Profile was too hidden.

## Still open
- Whether the bubble stays once the app has settled, or moves into the Profile menu.

## Where to see it
`docs/design/index.html`: the `MainTopBar` component, any main screen, and `FeedbackScreen`.

## Built (2026-12-15)
- The bubble is in `TopBar` (main kind) and on the course header. It opens the "how it works" pop-up of
  `FeedbackModeScreen` in the design (`src/feedback/FeedbackMode.tsx`): Start, tap what you mean, write a comment, add more,
  send them all at once. "Write it myself" opens `FeedbackScreen` (`src/screens/FeedbackScreen.tsx`), variant A of the design
  (pick a kind, then a sheet, then GitHub). Profile and About open the same screen.
- Things you can point at are shared pieces that call `useFeedbackTarget("A course row")` (`src/feedback/feedbackTargets.ts`).
  Text, icons, tags, buttons and the profile picture register themselves too, so a tap picks the smallest piece under the finger (a line of text, an icon), then a row or card, or else the whole screen. Their names are fixed words, never a course, grade or
  person, because the comment goes into a public issue.
- Deviations from the design, chosen by the owner: no "Send by email" (GitHub only, decision 0030 item 11) and no screenshot
  switch. No screenshot is ever attached, since it could show grades or course names on a public page. Comments are sent as
  text in the GitHub form (screen, named thing, comment, app and Android version); nothing is posted until the person presses
  the button on GitHub.
