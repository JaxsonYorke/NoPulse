# Open questions

Questions to settle with the owner before or during building.

## Code organization
- Folder names inside `src/`: settled in decision 0028 (repository, dated migrations, components by kind).
- Settled in 0028: every component lives in `components/<kind>/`, none beside a screen.
- Navigation typing: the scaffold puts it in `src/navigation/Navigation.tsx`. Confirm or move.

## Style and tooling
- Formatting and linting tools (Prettier, ESLint) and their settings
- TypeScript strictness: `strict` is on since the scaffold (decision 0008). Settled unless it gets in the way.
- Whether to add file header comments (comment style itself is settled: why, not what, one or two sentences)
- Tests: any, and where would they live?

## Project habits
- Final repo name
- Final app name and Android package id (placeholders in `app.json`, see decision 0008). Settle before the first install.
- How the app is run during development: emulator or the owner's phone

## Stack
- Settled on 2026-12-09: plain `expo-sqlite`, no Drizzle (decision 0027).

## Technical unknowns
Answered on 2026-11-30 in `guides/brightspace-api-findings.md`: which endpoints Dal allows, and that a
signed-in session alone is enough for GET requests (tested from a desktop browser).

Still open:
- Answered on 2026-11-30 by the owner's device test ("it worked"): Microsoft sign-in with MFA works inside the
  WebView, and the app reached the tabs afterwards, which means `fetch` shares the WebView's cookies on Android.
  Still to write down from `guides/login-device-test.md`: staying signed in after closing the app, and airplane mode.
- How long a Dal session stays valid, and how long before MFA is asked again. **The owner wants it kept alive as far as possible, and
  this is to be tested** (the test plan is in decision 0024).
- Sign-out: how to clear the WebView session. The owner approved a cookie library, but the usual one (`@react-native-cookies/cookies`)
  is unmaintained and unsupported on the New Architecture (checked with `expo-doctor`, 2026-11-30), so it was not installed.
  Candidate: `@preeternal/react-native-cookie-manager` 7.0.0 (MIT, a drop-in replacement made for the New Architecture, updated
  2026-09-21). Tried in a throwaway install: type-check passes and `expo-doctor` raises no warning about it. Installed on PR #7 (owner approved).
  It needs a dev build, and on iOS the WebView keeps its cookies in a separate store, so check on a real device that sign-out
  really signs out. The plain alternative is loading Dal's own sign-out page in the WebView.
- Session lifetime is still unknown, and what the app should do when a session expires while it is open
  (today it only checks on open and during sign-in)
- Which call returns upcoming work across all courses in one request (the cross-course calendar call returned 400)
- Dal's acceptable use policy was only partly read; nothing found about automated access
- Feedback: friends without a GitHub account can send an email instead. Which address? The design uses a placeholder, and the
  address will be public (the repo and the app are), so choose one you are happy to publish. Issues are public too, so the page warns
  not to include names, grades or course names.
- Reminders ring at the right time only with scheduled local notifications (the Expo notifications module, not added yet), and Android 13 and
  later asks for permission.
- Downloads: whether to add a first-run setup flow (sign-in, downloads, notifications) on top of the first-download question.
  owner's own pins are kept on the phone.
