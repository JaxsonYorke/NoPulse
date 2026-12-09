# Testing slice 1 on the phone (fetch layer and Courses)

Build and install as usual (`npm run android`, only when you are ready). If the installed build is older than the `expo-sqlite`
package, rebuild once, because the database is native code.

| Step | Do | Expect |
|---|---|---|
| 1 | Open the app while signed in, on Wi-Fi | The Courses tab shows your current courses. Names and codes are Brightspace's own, not yet tidied. |
| 2 | Pull down on Courses | A spinner, then the same list. |
| 3 | Turn on airplane mode, close the app completely, open it again | The app opens (no "could not reach Brightspace" page) and Courses still shows. A dark pill says "Offline · showing saved data". |
| 4 | Turn airplane mode off and tap Retry on the pill | The pill goes away. |
| 5 | Airplane mode on, pull down on Courses | "Couldn't refresh · showing saved data" and the pill. |
| 6 | Airplane mode on, **fresh install** (no saved data) | The old "Could not reach Brightspace" page, with Try again. That is expected: there is nothing saved to show. |

Please write down, without names: how many courses showed, whether any course was missing or extra, and what the **Code** line looks
like (its shape, for example "letters, digits and underscores", not the real text). That decides how the short code (SMPL 3101) and the
term are worked out, and whether the student-role filter (`ClasslistRoleName` equals "Student") matches Dal's real wording.

## Not covered yet
- The signed-out path through a real 403 (no safe way to force it). It is covered by reading the code: a 403 asks "who am I" first.
- The session lifetime probe (slice 1b).
