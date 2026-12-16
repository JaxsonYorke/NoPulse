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

- **Include past work** (owner's request, switch on the Calendar page, default on, setting `googleCalendarIncludePast`): the sync is
  given Today's Past group too (handed-in or graded work from the last 90 days) and overdue work, and past events are kept in step;
  off, only today and later is kept and earlier events are removed. The 90-day list is only asked for while sync is on.
- **Submitted work** gets a tick in front of its title and a "Submitted <date>" line, as a change to the same event.
- Tested against the real Google calendar on the emulator (2026-12-16): one test item was added, moved an hour and removed.

- **Assignments and quizzes as tasks** (owner's request, optional, off by default, setting `googleCalendarTasksOn`): with it on,
  assignments and quizzes go into a Google Tasks list named Brightspace instead of the calendar (their events are removed);
  discussions and course events stay events. The due day goes in the task's **deadline** field (`deadline.date`; the API has it, checked against Google's API definition on 2026-12-16). The task's other date, `due` (the app's "date/time"), holds the **day the work was released**: an assignment's `Availability.StartDate` or a quiz's `StartDate` (`DueItem.startsAt`), with the exact time in the notes ("Opens Sep 13, 9:00 AM"). The release date is used as it is, with no rule about how far before the due date it is; it is left empty when Brightspace gives none, and the sync clears a date that is no longer right. Not checked: quizzes' start dates and discussions (none in the one pinned course). Google keeps only a day, never a time, so the time is in the title (`CSCI 8892 · Assignment 3
  (11:59 PM)`). Submitted work is ticked; a task the person ticked in Google is never un-ticked. Google gives tasks its own ids, so
  each task's notes end with `NoPulse item: <id>` and a sync matches by that. Turning it off syncs at once and removes every task the app made, however old, and puts events back. Syncs run one at a time (a second waits for the first), because a slow sync overlapped by another once made duplicate tasks; a duplicate left by that is removed by the next sync.
  Google allows 30 task writes a minute, so task changes are spaced 2.1 s apart (a first sync of 100 items takes about 3.5 minutes).
  **Permission:** Google has no narrower Tasks scope than `https://www.googleapis.com/auth/tasks`, which covers all the person's
  task lists. The app only ever lists and changes the list it made. The scope is asked for only when the switch is first turned on.
  Cost: the Calendar and Tasks APIs are free and need no billing account.

## What leaves the phone
Title, course code and course name, and due time of upcoming items (and past ones with Include past work), to the person's own Google account, as events or, with the tasks option, as tasks. Never grades, notes,
announcements or names. Nothing goes to PostHog about it. `AGENTS.md` and the Privacy page say so.

## Not built
Reading ticks made in Google Tasks back into NoPulse, Choosing which courses or types are synced, a per-item colour, removing the calendar from inside the app (delete it in Google),
reading Google events into Today, iOS.
