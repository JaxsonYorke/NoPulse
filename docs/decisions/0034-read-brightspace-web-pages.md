# 0034: Read Brightspace's own web pages when the API refuses a student

Date: 2026-12-14. Status: **accepted** (owner, 2026-12-14: "we are going to need the HTML parsing... a very specific system, almost like a library").

## Why
Dal answers 403 to the API's "my submissions" call, so the app could not tell that an assignment was handed in (the owner submitted
it and Brightspace showed it). The web app's Submission History page lists it. More cases like this are expected.

## Decision
- A small library in a new top-level folder, `src/brightspaceWeb/`, described in `docs/architecture/web-pages.md`: one door that
  fetches a page (GET only, same queue and errors as `brightspaceGet`), one file that reads HTML, one file per page.
- New dependency (owner approved): `htmlparser2` (pure JavaScript). Jest needed `transformIgnorePatterns` in `package.json` extended
  with its packages because they are ES modules.
- Used only when the API cannot answer. A page that changes shape throws a `FormatError`, is reported to PostHog (decision 0033,
  fixed kind, status 0), and the app falls back to "unknown" and the Done tick. It is never read as "not submitted".
- Rejected: plain string matching (breaks quietly on small changes), node-html-parser (CSS selectors not needed yet).
