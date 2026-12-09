# 0024: Finding out that the Dal session ended, and keeping it from ending

Date: 2026-12-09. Status: proposed, for the owner to choose. Nothing is built. It follows decisions 0003, 0009 and 0023.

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

## Still open
- Whether keeping the session alive is acceptable. It is a normal use of the same call the app already makes at a low rate, but it is a
  choice about how the account is used, so the owner decides.
- Whether Live mode is worth building.

## Where to see it
`docs/design/index.html`: `NotificationSettingsScreen` (Staying signed in) and the design system page, Notifications (timing, sign-in ended).
