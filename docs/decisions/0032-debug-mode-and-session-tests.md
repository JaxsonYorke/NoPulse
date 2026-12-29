# 0032: Debug mode, and automated session tests

Date: 2026-12-14. Status: accepted (the owner's idea). Built. Follows decision 0024.

## Decision
- **Debug mode** is a switch for testing pages. Tapping the version number on About seven times turns it on (or off again), like Android's
  developer options. While it is on, About shows "Version 1.0.0 · debug mode on" and the testing pages (for now Session log). It belongs to the
  phone, not to a person, so it is kept in the key-value store (`expo-sqlite/kv-store`, key `debugMode`), outside the per-person databases.
- **Session tests** (on the Session log page) run decision 0024's test plan on their own, driven by the 15 minute background task:
  - **Idle-timeout test:** the app stays quiet and asks "who am I" after growing gaps of silence (15, 30, 60, 120, 240, 480, 720, 1440 minutes).
    The first gap that finds the session ended brackets the idle timeout. Opening the app counts as activity.
  - **Keep-alive test:** asks every tick until the session ends, then records how long it lasted in total.
  - Each test starts only if the first check says signed in, ends by itself when the session ends, and keeps a one-line result. Only
    times and yes/no answers are recorded.
  - Session-test checks disable silent SAML refresh so the results measure Brightspace's session lifetime, not the longer Microsoft sign-in lifetime.
- A "who am I" answer other than 401 or 403 (a busy server, 429, 5xx) no longer counts as "signed out". It is treated like a network
  failure. This protects the tests, and the app, from signing out on a hiccup.

## Not done
- No notification when a test ends (needs `expo-notifications`, phase 6). The result shows on the Session log page.
- The tests have not run on the phone yet. The logic is covered by unit tests (`sessionTestRepository.test.ts`).
