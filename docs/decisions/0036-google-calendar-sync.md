# 0036: A "Brightspace" calendar in the person's own Google Calendar

Date: 2026-12-16. Status: **accepted** (owner, 2026-12-16: "Google Calendar API", sync "everything Today lists"). Changes part of 0009
("nothing leaves the phone").

## Why
Professors often do not put their dates in Brightspace's calendar, so Brightspace's own calendar feed misses things. The app already
builds the full list (assignments, quizzes, discussion due dates, course events) for Today. This puts that list in Google Calendar.

## Decision
- A separate calendar named **Brightspace** in the person's Google account, made and kept up to date by the app. Items from Today with a
  due time from now on; one event per item, the half hour ending at the due time, no Google alarms (the app's own notifications remind).
  The person's own reminders are not synced. Finished, overdue and removed items are removed from the calendar.
- Google Calendar API over plain `fetch` (`src/calendar/googleCalendarApi.ts`). Sign-in with Google's native sign-in
  (`@react-native-google-signin/google-signin`, new dependency, owner approved the approach).
- Scope `calendar.app.created` only: the app can see and change only the calendar it made, never the person's other calendars.
- Each event has an id made from the item's id (`np` + hex), so a later sync finds it again with no stored list; only added, moved or
  removed events cause requests (`planCalendarSync`, tested). Sync runs from Today when the list changes (if turned on) and from
  **Sync now** on the Calendar page (Profile, Google Calendar).
- No Google client id or secret is in the code. On Android Google matches the app by package name and signing key. Setup is in
  `docs/guides/google-calendar-setup.md`.

## What leaves the phone
Title, course code and course name, and due time of upcoming items, to the person's own Google account. Never grades, notes,
announcements or names. Nothing goes to PostHog about it. `AGENTS.md` and the Privacy page say so.

## Not built
Choosing which courses or types are synced, a per-item colour, removing the calendar from inside the app (delete it in Google),
reading Google events into Today, iOS.
