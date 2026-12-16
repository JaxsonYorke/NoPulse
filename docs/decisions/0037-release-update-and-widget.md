# 0037: Signed releases, updating inside the app, and the Due soon widget

Date: 2026-12-16. Status: **accepted** (owner: "pretty easy to update", chose in-app install; chose `react-native-android-widget`).
Builds on 0026 (updates from GitHub Releases) and 0030 (decision 4, releases built by GitHub Actions).

## Releasing
- Pushing a tag like `v1.1.0` runs `.github/workflows/release.yml`: typecheck, lint, tests, then a signed release APK, then a GitHub
  release with the APK and a **SHA-256** line in its notes. A tag with a dash (`v1.1.0-beta.1`) is a pre-release.
- Only the owner can push tags, the workflow runs only in `JaxsonYorke/NoPulse` (never forks or pull requests), and the signing key
  lives in the protected `release` environment (owner approval before each run). Secrets: `NOPULSE_KEYSTORE_BASE64`,
  `NOPULSE_KEYSTORE_PASSWORD`, `NOPULSE_KEY_ALIAS`, `NOPULSE_KEY_PASSWORD`. Setup: `docs/guides/releasing.md`.
- `android/app/build.gradle` signs the release build with that key only when `NOPULSE_KEYSTORE_PATH` is set; otherwise it falls back to the
  debug key (local builds). The version name comes from the tag and the version code from the workflow run number (`-PnopulseVersionName`,
  `-PnopulseVersionCode`); a local build is 1 / 1.0.0. Release notes are written in `release-notes/<version>.md` before tagging.
- **Same key forever.** Android refuses an update signed with a different key. The key is backed up offline by the owner.
- Consequences of the new key: the Google OAuth Android client for `com.jaxsonyorke.nopulse` needs the release key's SHA-1 added (Google
  Cloud console), and an install signed with the debug key must be uninstalled once (back up first) before the first real release installs.

## Updating inside the app
- About → **Update** (and a row on Profile when one is waiting) asks GitHub's public releases list (`src/updates/`), shows the notes,
  downloads the APK with `expo-file-system` and hands it to Android's installer with `expo-intent-launcher`. Nothing about the person is
  sent. The first time, Android asks to allow "install unknown apps" for NoPulse (`REQUEST_INSTALL_PACKAGES`).
- Once a day on opening the app (switch "Check once a day", setting `updateAutoCheck`), "Include test versions" (`updateIncludePrereleases`),
  "Skip this version" (`updateSkippedVersion`). Drafts and releases without an APK are never offered.
- The in-app check is the download size; Android itself checks the signing key, so a tampered file cannot replace the app. The SHA-256 is
  shown for checking by hand. Checking it in the app would need `expo-crypto`; not added (ask first).
- New dependency: `expo-intent-launcher` (opens the installer; the plain alternative is none on Android).
- Alternatives considered: Obtainium (no code, but the person needs a second app), Google Play internal testing (smooth, $25 and Google's
  review), Android's PackageInstaller (more code for the same result). The in-app route needs nothing but GitHub.

## Home screen widget
- **Due soon** (4x2, resizable) via `react-native-android-widget` (new dependency, MIT). Left side: up to four open items (not done, not handed
  in), overdue first, each with title, course code and due time and a **circle that ticks it off** (owner's request). Right side
  (owner's request): a **notifications summary**, the unread count and the latest three titles (News or Grade, course code). Never a
  grade value (0030). Tapping elsewhere opens the app.
- Ticking from the widget is the app's own done tick (`item_state`, on the phone only, nothing sent to Brightspace); the next item moves
  up from a stored list of eight, and Today shows the tick without a restart.
- The widget cannot fetch data, so Today writes a snapshot (setting `widgetDueSoon`) after each settled list and redraws it
  (`src/hooks/useWidgetSync.ts`, `src/widgets/`). Android also redraws it every 30 minutes from that snapshot. Tapping opens the app.
- Native pieces are in `android/` (a provider class, `res/xml/widgetprovider_duesoon.xml`, manifest receiver and service) and mirrored in
  `app.json` so `expo prebuild` keeps them. The other widgets in 0026 (Today, Next up, Reminders, New grades) are not built yet.
