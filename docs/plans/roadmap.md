# Roadmap

**The detailed plan is `master-plan.md`. This is the short version.**

Plans can change. Decisions and architecture are recorded elsewhere.

## Phase 0: Set up
1. Create the GitHub repo on the personal account. Done (public, so never commit secrets or personal data).
2. Check the Mac environment and write it down. Done (`guides/environment-setup.md`).
3. Scaffold the app (Expo template, TypeScript, React Navigation 7). Done (decision 0008). The owner still
   has to confirm the placeholder app name and package id.

## Phase 1: Prove the connection
Done on 2026-11-30 from a desktop browser (see `guides/brightspace-api-findings.md`): items 2 and 3.
Item 1 worked on the owner's Samsung on 2026-11-30. Still to record: how long the session lasts.
1. WebView login to Dal's Brightspace. Done (decision 0010): sign-in with MFA worked on the real device.
   Test steps are in `guides/login-device-test.md`. No sign-out yet.
2. Call the versions endpoint and a "who am I" endpoint.
3. Find out which endpoints Dal allows for students.

## Phase 2: Core screens
1. Course list
2. Today: everything due, across courses
3. Grades
4. Inbox: announcements
5. Course content and files, with the web view fallback

## Phase 3: Personal tools
1. Done checkmarks and pinned or hidden courses (local database)
2. Calendar sync to a dedicated "Dal" calendar
3. Notifications for due dates and new grades
4. Grade calculator

## Phase 4: Widgets (Android)
Home screen widgets, likely with a small Kotlin piece.

## To test early: session lifetime
How long a Dal session lasts idle, whether a tiny check about every 15 minutes keeps it alive, and whether Android runs the checks on time.
The plan is in decision 0024. It shapes the notifications (decision 0023), so it comes before building them.

## Later ideas (not scheduled)
- **Check the grade weights.** Brightspace gives a weight for every grade item, but it is not yet confirmed that they match
  the syllabus. Compare a few by hand before the Grades screen is trusted for standing.
- **Read the syllabus with OCR** for general course information (weights, policies, dates), and as a check on the weights
  above. A big job, so only after the core screens work.
