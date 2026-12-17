# 0035: Notifications are made on the phone

Date: 2026-12-15. Status: **accepted** (owner, 2026-12-15: add `expo-notifications`; first slice "everything including the background check").

## Decision
- Package: `expo-notifications` (owner approved). No server and no push service: every notification is made by the app on the phone.
- Two sources. **Alarms** planned from Today's items and the person's reminders (`src/utils/planNotifications.ts`, scheduled by
  `src/hooks/useNotificationSync.ts`). **The background check** (`src/repository/notificationCheckRepository.ts`), run by the existing
  `session-check` background task and once each time the app opens, looks in each pinned course for new announcements, posted grades and
  new feedback.
- The check remembers what it has seen in `seen_items`. A course's first look only records what is there (the baseline), so a first run
  announces nothing. A kind the person turned off is recorded without a notification. Quiet hours (10 PM to 7 AM Dal time) and the
  limit of 5 notifications an hour leave a thing unseen, so a later check posts it.
- A grade's value is never read into a notification, the log or `seen_items` (decision 0013). Only that a grade or comment exists.
- Posted notifications are listed in `notification_log`, which feeds the Notifications screen and the bell count.
- A signed-out session posts one "Sign in to Brightspace" notification, not one per check.
- The `USE_EXACT_ALARM` permission lets reminders fire on time without a settings step. It is meant for alarm and calendar apps, so
  Google Play could question it. That only matters if the app is ever published.

## Not built yet
Daily summary, per-course mute, tap opens the exact page, Snooze and Mark done buttons, quiz-opens alerts, content-opened alerts.
