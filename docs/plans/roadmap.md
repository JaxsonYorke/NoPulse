# Roadmap

Plans can change. Decisions and architecture are recorded elsewhere.

## Phase 0: Set up
1. Create the GitHub repo on the personal account. Done (public, so never commit secrets or personal data).
2. Check the Mac environment and write it down. Done (`guides/environment-setup.md`).
3. Scaffold the app (Expo template, TypeScript, React Navigation 7). Done (decision 0008). The owner still
   has to confirm the placeholder app name and package id.

## Phase 1: Prove the connection
Done on 2026-11-30 from a desktop browser (see `guides/brightspace-api-findings.md`): items 2 and 3.
Still to do on the real device: item 1, plus the cookie-sharing and session-lifetime questions.
1. WebView login to Dal's Brightspace. Implemented (decision 0010) but NOT yet tested on the real device.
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
