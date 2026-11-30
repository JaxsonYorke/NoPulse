# 0003: Log in through a WebView and reuse the session

Date: 2026-11-30. Status: accepted, needs testing.

## Decision
Show Dal's sign-in page in a WebView, let the owner sign in normally (including MFA), then call
Brightspace REST endpoints with that session.

## Reasons
Official OAuth would need Dal IT to register the app, which is unlikely for a student project.

## Known risks
- Sessions expire. The app must detect this and ask for sign-in again.
- Background checks stop working while the session is expired.
- On Android, fetch may share cookies with the WebView automatically. This needs to be verified
  early. If not, copy cookies out with a cookie library.
- Some endpoints may be blocked for students.
