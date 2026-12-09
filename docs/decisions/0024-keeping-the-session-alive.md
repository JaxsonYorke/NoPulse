# 0024: Finding out that the Dal session ended, and keeping it from ending

Date: 2026-12-09. Status: accepted by the owner (2026-12-09): do whatever can be done to keep the session alive, and **test it**. Nothing is built. It follows decisions 0003, 0009 and 0023.

## The problem
The app should know quickly when the Dal sign-in has ended, so it can ask the person to sign in again and keep checking for grades and
announcements. But Brightspace does not tell the app when a session ends. The app can only find out by asking.

## Why it cannot be instant
- There is **no server** (decision 0009), so nothing can push a message to the phone, and Brightspace has no way for a student to be told.
- Push needs a sender. Our own server would need the person's credentials or a long-lived token to log in as them, and a student cannot
  register an app with Brightspace (that is admin only). Brightspace's own push goes to Dal's own app through Dal's servers, which this app
  cannot use. Email or SMS from Brightspace cannot be read by the app, and the calendar feed is also pulled, not pushed.
- So the only way is **pull**: the app asks, and shows the result itself as a local notification, the way decision 0023 designs it.

## What the design does about it
1. **Notify as soon as the app finds out.** A failed background check (about every 15 to 30 minutes, when Android runs it) or opening the app
   shows the "sign-in needed" notification at once.
2. **Keep the session alive** (a switch, on by default in the design). A tiny check (the same "who am I" call the app already makes) about
   every 15 minutes stops an idle timeout from ending the session. It uses very little data and battery.
3. **Warn before it ends.** If the length of a session is known, an alarm on the phone can ask the person to sign in again shortly
   before it would end, while it is easy.
4. **Live mode** (a switch, off by default): checks every few minutes with a permanent notification (an Android foreground service). More
   battery, for exam weeks.

## What is not known yet
- How long a Dal session lasts when idle, and its longest total length (it may also need Microsoft sign-in and MFA again). This is **not
  measured**. The first build should record, on the owner's phone only, how long each session lasts, so 3 can use real numbers.
- Whether Android lets a check run every 15 minutes in practice (battery saver and Doze can delay it).
- Whether a foreground service is allowed for this kind of app and how to build it. It may need custom native code or a package, which is
  not added without asking.
- iOS: background checks are decided by iOS and are much less frequent, so keeping the session alive works poorly there.

## Decision
The owner wants the app to **try everything reasonable to keep the Dal session alive**: the keep-alive check, the warning before it ends, and
Live mode if testing says it helps. How well each works is **not known, so it has to be tested** before it is relied on.

## Test plan (on the owner's own phone, with the owner's own account)
Run these once the first build can make the checks. Each one only records **times and yes or no results**. It never records cookie values,
tokens, addresses of pages, or anything from Brightspace.
1. **Idle timeout.** Sign in, make no checks, and ask "who am I" at growing gaps (15 minutes, 30, 1 hour, 2, 4, 8) until it says signed out.
   Record how long it took.
2. **Does a keep-alive check help?** Repeat with a check every 15 minutes. If the session outlives the idle time, checks reset the timer.
3. **Longest total length.** With checks running, note when the session still ends (for example after some hours or a day), and whether
   Microsoft sign-in and MFA are asked again. This is the end that cannot be prevented, and the one the "warn me" alert is for.
4. **Which cookies are involved.** Note only their **names and expiry times** (whether they are session cookies or have a date), never values.
5. **Does Android keep to 15 minutes?** Log the real gap between background checks over a few days, with battery saver on and off, with the
   screen locked overnight, and in Doze. Record how late they get.
6. **Live mode.** Check that a foreground service (a permanent notification) keeps checks every few minutes, and what it costs in battery
   over a day.
7. **How often it fails in daily use.** Count the "sign-in needed" notifications per week with keep-alive on and off.

Results go in `guides/brightspace-api-findings.md` (the session lifetime) and back into this decision. The log lives in the app's own
storage on the phone, and the owner can look at it (a diagnostics page, not part of the normal settings).

## Rules while testing
- Keep the request rate low: one cheap call about every 15 minutes (4 an hour), not a loop. Back off on any error or HTTP 429.
- Never print or save cookies, tokens or passwords, in logs, chat or commits.
- Follow the device rules in `AGENTS.md`: check the app is the focused window before any `adb` tap on the phone.

## Still open
- Whether Live mode is worth building (decided after test 6).
- The warning alert needs the real session length from tests 1 to 3.

## Where to see it
`docs/design/index.html`: `NotificationSettingsScreen` (Staying signed in) and the design system page, Notifications (timing, sign-in ended).
