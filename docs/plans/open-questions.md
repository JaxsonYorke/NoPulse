# Open questions

Questions to settle with the owner before or during building.

## Code organization
- Exact folder names inside `src/`. The scaffold uses the proposed ones; still to be confirmed.
- Where do screen-specific small components live, in `components/` or beside the screen?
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
- Drizzle or plain `expo-sqlite`. Decided when Phase 3 starts, see decision 0006.

## Technical unknowns
Answered on 2026-11-30 in `guides/brightspace-api-findings.md`: which endpoints Dal allows, and that a
signed-in session alone is enough for GET requests (tested from a desktop browser).

Still open:
- Whether React Native's `fetch` shares cookies with the WebView on Android (needs a real device test)
- Whether Microsoft sign-in with MFA works inside a WebView at Dal
- How long a Dal session stays valid, and how long before MFA is asked again
- Sign-out: how to clear the WebView session (needs a cookie library or another approach, which needs a decision)
- Session lifetime is still unknown, and what the app should do when a session expires while it is open
  (today it only checks on open and during sign-in)
- Which call returns upcoming work across all courses in one request (the cross-course calendar call returned 400)
- Dal's acceptable use policy was only partly read; nothing found about automated access
