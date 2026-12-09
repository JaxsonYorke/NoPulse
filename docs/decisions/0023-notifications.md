# 0023: How NoPulse's notifications look and behave

Date: 2026-12-09. Status: accepted as designs. None of this is built yet. It follows decisions 0009 (no server) and 0003 (sign-in).

## Decisions
- **Nine kinds of notification**, each an Android channel the phone can mute on its own: due soon, quiz opens or closes, my reminders,
  new grade, new feedback, announcement, content opened, daily summary, and sign-in needed. The design system page (Notifications) gives each
  its colour, importance, sound, lock screen content, the page a tap opens, and what makes it.
- **Importance:** only the urgent kinds (something due within three hours, a quiz opening, my own reminders) make a sound and slide in as a
  heads-up. The rest are quiet.
- **A grade notification never shows the grade, anywhere.** Not on the lock screen, not in the shade. It only says there is a new one, and
  the same for feedback. There is no setting to change this (owner's decision, 2026-12-09).
- **Quiet hours** (on by default in the design) hold sound and banners from 10:00 PM to 7:00 AM, and a **daily summary** can replace the separate
  alerts. Reminders the owner set still ring.
- **Grouping is an option**: by kind (default), by course, or not grouped (one list, newest first). A course can also be muted.
- **Buttons** are at most two and save opening the app (Mark done, Snooze, Mark read).
- **A tap opens the exact page** (the assignment, the quiz, the announcement), and a notification clears when the thing is dealt with.
- **No real push.** There is no server, so every notification is made on the phone: scheduled alarms for due-soon, quiz and reminder ones,
  and a background check about every 30 minutes for grades, feedback and announcements. Android decides when the check runs, so those can
  be late, and the check only works while the Dal sign-in is valid (a "sign-in needed" notification says when it is not).
- At most five notifications an hour. Extra ones fold into "N new things".

## Still open
- Which lead times are on by default, and whether heads-up banners are wanted at all.
- Whether 30 minutes is the right background check, given the battery.
- Whether grades and feedback should be one switch, and whether quiet hours have times the owner can change.
- This needs Expo's notifications module and a background task module, neither added yet. Nothing is added without asking.

## Platforms
Android is the tested platform and is what the designs show. iOS draws notifications its own way (the app icon, no colours, buttons on a
press and hold, grouping by thread), so it gets the plainer version, and its background checks are far less frequent. See the design
system page, Notifications, "On Android and on iOS".

## Where to see it
`docs/design/index.html`: the design system page (Notifications), `components/SystemNotifications`, and `NotificationSettingsScreen`.
