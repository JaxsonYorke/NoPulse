# 0011: One top bar, with profile on the left and notifications on the right

Date: 2026-11-30. Status: accepted as a design. Not built yet.

## Decision
The four main screens (Today, Courses, Grades, Inbox) share one top bar:
- a **profile picture button** at the top left, which opens `ProfileScreen`
- the **page title**, centred
- a **notifications button** at the top right, which opens `NotificationsScreen`

Screens opened from those (Profile, Notifications, and later a course) replace the profile picture with a **back
arrow**. The title stays centred, and there can be one action on the right.

Notifications is a real in-app screen, not only how the Android notifications look. Profile shows who is signed in,
the few settings the app has, and sign out.

## Reasons
- It is the owner's choice (2026-11-30).
- Both entry points are one tap away from every main screen, while the bottom tab bar keeps the four main areas.

## Not decided yet
- Whether the bell shows a dot or a count (the designs show both as variants).
- The profile picture's source. Brightspace has `profile/myProfile/image` (docs only, untested). Until it is tested the
  design falls back to initials.
- Sign-out needs a way to clear the WebView session, which needs a cookie library (decision 0010).
- The look of a single Android system notification is a separate design.

## Where to see it
`docs/design/index.html`: the `MainTopBar` component, `ProfileScreen`, `NotificationsScreen`, and the main screens.
