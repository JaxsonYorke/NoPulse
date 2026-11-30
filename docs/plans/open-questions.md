# Open questions

Questions to settle with the owner before or during building.

## Code organization
- Exact folder names inside `src/` (are the proposed ones right?)
- Where do screen-specific small components live, in `components/` or beside the screen?
- Where does navigation typing live?

## Style and tooling
- Formatting and linting tools (Prettier, ESLint) and their settings
- How strict should TypeScript be?
- Whether to add file header comments (comment style itself is settled: why, not what, one or two sentences)
- Tests: any, and where would they live?

## Project habits
- Final repo name

## Stack
- React Navigation 7 or 8. As of 2026-11-30 version 8 is still alpha (needs React Native 0.83+, Expo SDK 55+,
  the new architecture, and a dev build). It defaults to native bottom tabs and infers route types.
  Recommendation: start on 7, move once 8 is stable.
- Drizzle or plain `expo-sqlite`. Decided when Phase 3 starts, see decision 0006.

## Technical unknowns
Answered on 2026-11-30 in `guides/brightspace-api-findings.md`: which endpoints Dal allows, and that a
signed-in session alone is enough for GET requests (tested from a desktop browser).

Still open:
- Whether React Native's `fetch` shares cookies with the WebView on Android (needs a real device test)
- Whether Microsoft sign-in with MFA works inside a WebView at Dal
- How long a Dal session stays valid, and how long before MFA is asked again
- Which call returns upcoming work across all courses in one request (the cross-course calendar call returned 400)
- Dal's acceptable use policy was only partly read; nothing found about automated access
