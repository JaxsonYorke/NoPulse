# 0033: PostHog for usage analytics and error reporting

Date: 2026-12-14. Status: **accepted and built** (owner, 2026-12-14): PostHog; usage counts asked for in the onboarding, error reports always on.
Built: the sending code, the Privacy page with the switch, the filter, and the first-run onboarding page (page 8 of the designed ten). Still needed: a
PostHog project key in `.env` (see `.env.example`), and a release build, because the development build sends nothing.

## Decision
- One SDK, `posthog-react-native`, for both usage events and error reports (JavaScript errors and native crashes). PostHog's free error
  tracking is 100,000 exceptions a month. Chosen over Amplitude plus Sentry to have one dependency, one account and one thing to explain to Dal IT.
- This changes decision 0009 ("nothing is sent to any server") and the wording on the About page, which must be reworded in the same change.

## Rules (proposed, to be confirmed by the owner)
- **Usage analytics are opt-in.** Asked on page 8 of the onboarding ("Helping improve NoPulse"), off until the person turns it on, and changeable
  later in Profile. Nothing is sent before the person has answered. The owner can leave it on for their own phone.
- **Error reports are always on, with no switch** (the owner's decision). The onboarding page says so in plain words. Because they cannot be turned
  off, they must be strictly scrubbed (next rules).
- **Only these may be sent:** screen opened, feature used (for example "Edit details saved"), app version, phone model and Android version, an
  error and its stack. **Never:** course names, codes or ids, assignment or topic titles, grades, announcements, the person's name, user name or
  Dal Identifier, cookies, tokens, or any Brightspace address.
- The identifier is a random id made on the phone (not the Dal Identifier). Signing out makes a new one.
- Error reports: the error text can contain Brightspace data (a Zod validation error can quote the value it received), so only the error's kind
  and stack are sent, not its message. No network breadcrumbs (the addresses contain course ids), no request or response bodies, scrubbed before they leave the phone.
- The debug build ("NoPulse Dev") sends nothing.
- The project key lives in an untracked `.env` (`EXPO_PUBLIC_POSTHOG_KEY`, optionally `EXPO_PUBLIC_POSTHOG_HOST` for the EU cloud), never in the repo.
- The letter to Dal IT mentions it.

## Refused Brightspace requests (added 2026-12-14, the owner's request)
Found on the phone: Dal answered 403 to the "did I submit" request, and the app had swallowed it silently. A request that
Brightspace refuses (any HTTP status the app cannot use) or answers in an unexpected shape is now reported as an `api problem`
event, **always on like an error report**. It carries only a fixed kind of request (`apiCallNames` in
`src/api/analyticsEvents.ts`, for example `assignment submissions`) and a status number (0 means the shape was not what the
app expects), plus PostHog's own `$` properties. Never the address, because it holds course and item numbers. It is sent
once per kind and number each time the app starts. The filter drops it if the kind is not on the list. Offline and signed-out
are not reported.

## Packages (installed, owner approved)
`posthog-react-native`, plus `expo-file-system`, `expo-application`, `expo-device`, `expo-localization` (PostHog's Expo setup). Native modules, so
both apps must be rebuilt. Plain alternative: none, or a share-sheet "send diagnostics" button.

## Where it goes
After the Today and Courses work, as its own step, so the two apps are rebuilt once. The onboarding page is designed. The switch is designed on the Privacy page (Profile, About, Privacy), which also now names PostHog, says error reports are always on, and no longer claims there is no tracking. The About text changes the same way when this is built.

## How it is built
- `src/api/analytics.ts` creates the client (only when `EXPO_PUBLIC_POSTHOG_KEY` is set and the build is not the development one) and
  exposes `trackScreen`, `trackFeature` and `resetAnalyticsIdentity`. `index.ts` starts it before anything renders.
- `src/api/analyticsFilter.ts` is the last check, as PostHog's `before_send`. It is a plain function with tests. It sends `$exception`
  with the text removed (`$exception_values`, each `value` in `$exception_list`, the steps and the component stack), sends the two usage
  events only when consent is on, and drops everything else, so no automatic PostHog event can leave by default.
- Consent belongs to the person (owner, 2026-12-14): it is the `analyticsConsent` row in the `settings` table of that person's own database
  (decision 0031, migration 2026-12-14-02). The PostHog filter needs the answer at once, so `loadAnalyticsConsent` reads it into memory when
  Brightspace says who is signed in, and `clearAnalyticsConsent` drops it on sign-out. Nobody signed in or not answered yet counts as off.
  If the database cannot be read the answer is off. A second person on the same phone is asked for their own answer.
- The onboarding page is built (`OnboardingScreen`, first screen in the navigator for a signed-in person with no answer). It is page 8 of the
  designed ten and the only page so far. Continue saves the answer, yes or no, and the app opens.
- A usage count is sent straight away (flush) because the filter runs when an event is made, not when it is sent. Without that, a count made
  while consent was on could leave the queue after the person switched it off. Offline, it still waits in the queue (known, small).
- Screens are counted from the navigator's state change in `Navigation.tsx`: the name only, never the parameters (they hold course ids).
- Automatic extras are off: app lifecycle events, session replay, feature flags, person profiles, console capture, GeoIP.
- Sign-out calls `reset()`, so the next person gets a new random id.
- No native crash plugin (`@posthog/react-native-plugin`) is installed, so only JavaScript errors are reported. Native crashes would need it.

## To do in the PostHog project (the owner)
- Turn on "Discard client IP data" in the project settings. The phone's address is still seen by the server otherwise.
- Pick the US or EU cloud when creating the project. For the EU cloud set `EXPO_PUBLIC_POSTHOG_HOST=https://eu.i.posthog.com`.

## Adding a usage count (the system)
1. Add the fixed name to `featureNames` (or a screen route name to `screenNames`) in `src/api/analyticsEvents.ts`. Names are plain words and
   never contain a course, grade, title or person.
2. Call `trackFeature('the name')` where it happens (after the action succeeded). TypeScript refuses any name not on the list.
3. If a name is not on the list the filter drops the event anyway, and it keeps only that one value and PostHog's own `$` properties.
4. Add the plain-words description to the Privacy page only if it is a new kind of thing (the page already says "which screens and features you use").
Used so far: screens Today, Courses, Grades, Inbox, Notifications, Profile, NotificationSettings, Appearance, About, Privacy; features course
colour changed, pinned, unpinned, hidden, unhidden, details edited, signed out, analytics test.

## How it was tested (2026-12-14)
- Unit tests of the filter (`analyticsFilter.test.ts`): error text removed, usage events dropped without consent, unknown names and extra
  properties dropped.
- End to end on the emulator against a local stand-in for PostHog (a throwaway script, not in the repo; the debug build was allowed to send
  with `EXPO_PUBLIC_POSTHOG_IN_DEV=true` and the stand-in's address as the host). Seen arriving: an error with an empty message; a
  "feature used" with only `feature`; a "screen opened" with only `screen`, and none of the screens opened before the switch was turned on.
- Not yet tested against real PostHog (needs a project key). The debug page (About, with debug mode on, then Analytics) shows the status and has
  buttons that send a test error and a test usage count to look for in the dashboard.
