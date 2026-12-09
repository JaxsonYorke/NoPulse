# 0015: A feedback bubble next to the profile picture

Date: 2026-12-01. Status: accepted as a design. Not built yet. It adds to decision 0011 and does not replace it.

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
