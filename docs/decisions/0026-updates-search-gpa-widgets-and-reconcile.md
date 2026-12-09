# 0026: App updates from GitHub, search, GPA, widgets, and the first reconcile fixes

Date: 2026-12-09. Status: accepted as designs. None of this is built yet. It follows decisions 0019, 0022, 0023 and 0025.

## Decisions
- **Updates come from GitHub Releases** (`UpdateScreen`, opened from About, with a card on Profile). The owner publishes a release for
  each version (a tag such as `v1.1.0`, notes written for people, the signed APK attached, its SHA-256 in the notes). The app asks GitHub
  for the latest release (a public call, nothing about the person sent), compares versions, shows the notes, downloads the APK, checks the
  SHA-256, and hands it to Android's installer. A switch controls automatic checking (once a day when the app opens) and one includes
  pre-release test versions. The release signing key must stay the same, or Android refuses the update. It is never committed.
- **Search** (`SearchScreen`): one box from a magnifier in the main top bar, searching saved data on the phone, with scope chips and an
  optional one-time "search inside course content". Brightspace's own search is not used. Grades are never searched.
- **GPA** (`GpaScreen`): term, finished-terms and cumulative GPA, a goal, and a what-if for the current term. Reached from a GPA chip on
  Grades. Credit hours are typed by the owner. It is an estimate, never a transcript.
- **Home screen widgets** (`components/HomeScreenWidgets`): Due soon, Today, Next up, Reminders and New grades, solid or transparent.
  They never show a grade. They draw a snapshot the app writes after each check. They are added from the phone's home screen (touch and hold, Widgets), never inside the app. The viewer shows those steps, and solid or transparent is an option on each widget, not a variant.
- **Reconcile fixes done:** list style is now a row on the Appearance page (the same six styles as the design system page); the feedback
  bubble is on Profile and Notifications; reminders show at the top of Today (missed and due today) and in Notifications (own filter);
  onboarding gained a Backup page and, on Alerts, due lead time, how often to check, and quiet hours.
- **Second reconcile round:** the feedback bubble is on every pushed settings page (Appearance, Notification settings, Downloads, Your data,
  About, Reminders, Licences, Privacy); reminders also show in Today's Timeline and Calendar; About links to two new pages, **Privacy**
  (plain words, restating decision 0009) and **Open source licenses** (built from `package.json` at build time, no new dependency). The
  View and Rearrange controls stay different on each page on purpose. Course tools such as groups and SCORM are left as they are.

## Still open
- Whether GitHub Actions should build and publish the signed APK on a tag (needs the key as a repository secret).
- A widget library (`react-native-android-widget`, unvetted) versus a small Kotlin provider. Nothing is added.
- Dal's GPA points (4.3 scale) are unconfirmed. Check with the Registrar before trusting the numbers.
- Whether past terms Brightspace no longer shows can be typed in by hand.

## Where to see it
`docs/design/index.html`: `UpdateScreen`, `SearchScreen`, `GpaScreen`, `HomeScreenWidgets`, `AppearanceScreen` (List style),
`TodayScreen` and `NotificationsScreen` (reminders), `OnboardingScreen` (Backup, Alerts).
