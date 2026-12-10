# Testing slice 1 on the phone (fetch layer and Courses)

**Metro and airplane mode:** the debug app loads its code from Metro over Wi-Fi, so airplane mode cuts it. To test offline, either plug in
USB and run `adb reverse tcp:8081 tcp:8081` before turning airplane mode on, or install a release build (no Metro).

Every screen except Courses and the Profile name still shows **fake data**, under a red "FAKE DATA" banner. That is expected.

Build and install as usual (`npm run android`, only when you are ready). If the installed build is older than the `expo-sqlite`
package, rebuild once, because the database is native code.

| Step | Do | Expect |
|---|---|---|
| 1 | Open the app while signed in, on Wi-Fi | The Courses tab shows your current courses. Names and codes are Brightspace's own, not yet tidied. |
| 2 | Pull down on Courses | A spinner, then the same list. |
| 3 | Turn on airplane mode, close the app completely, open it again | The app opens (no "could not reach Brightspace" page) and Courses still shows. The existing "Offline" pill shows under the top bar, with how long ago the data was saved. |
| 4 | Turn airplane mode off and tap Retry on the pill | The pill goes away. |
| 5 | Hold a course, tap Edit details, type a nickname and a code, tap Save | The card shows the nickname and the code. Close and reopen the app: it is still there. Reopen the sheet and tap "Use Brightspace's": it goes back. **Close the app completely first, so the new database table is created.** |
| 6 | Airplane mode on, **fresh install** (no saved data) | The old "Could not reach Brightspace" page, with Try again. That is expected: there is nothing saved to show. |

Please write down, without names: how many courses showed, whether any course was missing or extra, and what the **Code** line looks
like (its shape, for example "letters, digits and underscores", not the real text). That decides how the short code (SMPL 3101) and the
term are worked out, and whether the student-role filter (`ClasslistRoleName` equals "Student") matches Dal's real wording.

## Not covered yet
- The signed-out path through a real 403 (no safe way to force it). It is covered by reading the code: a 403 asks "who am I" first.
- The session lifetime probe (slice 1b).
