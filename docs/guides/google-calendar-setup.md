# Google Calendar setup (once, by the owner)

The app needs a Google Cloud project so Google lets it ask for sign-in. Nothing secret goes in the code. Do this with your own Google account.

1. Open https://console.cloud.google.com and make a project (for example "NoPulse").
2. **APIs and services > Library:** enable **Google Calendar API**.
3. **OAuth consent screen (Google Auth platform):** user type **External**, app name NoPulse, your email as support and developer contact.
   Add the scope `.../auth/calendar.app.created`. Leave publishing status **Testing** and add **your own Google account (and any friend
   who will use it) as a test user**. Testing mode needs no review; each test user sees an "unverified app" screen once.
4. **Credentials > Create credentials > OAuth client ID > Android**, one per build, both with the same SHA-1:
   - Package `com.jaxsonyorke.nopulse` (the release APK) and package `com.jaxsonyorke.nopulse.debug` (the debug build).
   - SHA-1 of the signing key (both builds are signed with `android/app/debug.keystore`): `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`.
   Check it with `keytool -list -v -keystore android/app/debug.keystore -storepass android -alias androiddebugkey`.
5. **Only for the tasks option:** in **APIs and services > Library** also enable **Google Tasks API**, and add the scope
   `.../auth/tasks` on the OAuth consent screen (Data access). Without both, turning "Assignments and quizzes as tasks" on fails.
6. Install a build made after the dependency was added, open Profile > Google Calendar > Connect.

Releases built by GitHub Actions (decision 0037) are signed with the release key, so its SHA-1 must be added to the `com.jaxsonyorke.nopulse` client too (`docs/guides/releasing.md`).

A friend who builds the APK with their own key needs their own SHA-1 added as another Android client (or their own project).
Test-mode tokens expire after 7 days, so the app may ask to connect again weekly until the project is published.
