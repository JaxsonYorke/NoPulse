# 0033: PostHog for usage analytics and error reporting

Date: 2026-12-14. Status: **proposed**. The tool is the owner's choice (PostHog, instead of Amplitude plus Sentry). Not built. Still open: the consent
default, a PostHog account and project key, and approval of the packages.

## Decision
- One SDK, `posthog-react-native`, for both usage events and error reports (JavaScript errors and native crashes). PostHog's free error
  tracking is 100,000 exceptions a month. Chosen over Amplitude plus Sentry to have one dependency, one account and one thing to explain to Dal IT.
- This changes decision 0009 ("nothing is sent to any server") and the wording on the About page, which must be reworded in the same change.

## Rules (proposed, to be confirmed by the owner)
- **Opt-in.** A switch in Settings, off by default for every install. The owner can leave it on for their own phone.
- **Only these may be sent:** screen opened, feature used (for example "Edit details saved"), app version, phone model and Android version, an
  error and its stack. **Never:** course names, codes or ids, assignment or topic titles, grades, announcements, the person's name, user name or
  Dal Identifier, cookies, tokens, or any Brightspace address.
- The identifier is a random id made on the phone (not the Dal Identifier). Signing out makes a new one.
- Error reports: no network breadcrumbs (the addresses contain course ids), no request or response bodies, scrubbed before they leave the phone.
- The debug build ("NoPulse Dev") sends nothing.
- The project key lives in an untracked `.env` (`EXPO_PUBLIC_POSTHOG_KEY`, optionally `EXPO_PUBLIC_POSTHOG_HOST` for the EU cloud), never in the repo.
- The letter to Dal IT mentions it.

## Packages (ask before installing)
`posthog-react-native`, plus `expo-file-system`, `expo-application`, `expo-device`, `expo-localization` (PostHog's Expo setup). Native modules, so
both apps must be rebuilt. Plain alternative: none, or a share-sheet "send diagnostics" button.

## Where it goes
After the Today and Courses work, as its own step, so the two apps are rebuilt once. Needs a screen in Settings for the switch (design first).
