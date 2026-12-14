# 0033: PostHog for usage analytics and error reporting

Date: 2026-12-14. Status: **accepted in part** (owner, 2026-12-14): PostHog; analytics asked for in the onboarding, error reporting always on. The design has the
onboarding step (page 8). Not built. Still open: a PostHog account and project key, approval of the packages, 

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

## Packages (ask before installing)
`posthog-react-native`, plus `expo-file-system`, `expo-application`, `expo-device`, `expo-localization` (PostHog's Expo setup). Native modules, so
both apps must be rebuilt. Plain alternative: none, or a share-sheet "send diagnostics" button.

## Where it goes
After the Today and Courses work, as its own step, so the two apps are rebuilt once. The onboarding page is designed. The switch is designed on the Privacy page (Profile, About, Privacy), which also now names PostHog, says error reports are always on, and no longer claims there is no tracking. The About text changes the same way when this is built.
