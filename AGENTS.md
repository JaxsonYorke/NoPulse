# AGENTS.md

Instructions for AI coding tools (and a quick summary for humans) working in this repo.

## What this project is
A personal Android app, built with React Native, that talks to Dalhousie's Brightspace through the
same web session the owner already logs in with. It is a custom front end meant to replace the
Brightspace Pulse app for the owner, and a proof of concept: new features get added whenever the owner
thinks "I wish I could do that". See `docs/` for details.

## The most important rule
The owner is an experienced developer and will extend the app by hand, on their own branches, alongside
AI work. Keep the code consistent and easy to pick up. When in doubt, pick the simpler and more obvious
option.

## Working style
- Ask before making structural decisions (folders, new libraries, new patterns). Do not decide silently.
- Ask before removing anything that exists on purpose (a field, a button, a behavior), even during a
  refactor or restyle. Default to keeping it.
- Smallest change that works. When options differ in size, say how many files and roughly how many
  lines each touches before the owner picks.
- Fix the cause, do not guard against it. Replace broken logic instead of layering more on top.
- Do not state a cause you have not checked. Prove each step, or label it unverified.
- Check the owner's answers against the code before building on them, and say so if something is wrong.
- If a question was already settled, restate the answer briefly instead of re-investigating.
- Do not add a dependency without asking first. Say what it does and what the plain alternative is.
- After any change, say in chat: new or changed config and environment values (with defaults),
  database migrations, new files by path, and changes to shared files (navigation, app entry, build config).
- Update the docs in the same change when you alter behavior, structure, or a decision.
- Settle open questions before an irreversible step such as a push.
- Git: follow `docs/guides/git-workflow.md`.
- Do not edit files with `sed` (it breaks on macOS). Use the edit tool.

## Code rules
- Follow `docs/guides/code-conventions.md` for folders and naming. Summary:
  - Organized by type: `screens/`, `components/`, `hooks/`, `api/`, and so on.
  - Components and screens: PascalCase files (`CourseList.tsx`). Everything else: camelCase (`getCourses.ts`).
- Import `Text` from `src/components/ui/Text`, not from `react-native`: it applies the person's Text size setting.
- Names must say what a thing is or does. No abbreviations, no clever names.
- Comments explain why, not what, in a sentence or two.
- TypeScript everywhere. Avoid `any`.

## Safety rules for Brightspace
- Read-only requests only, unless the owner explicitly approves a specific write. Decision 0030 allows four writes (mark discussion posts read, bookmark a topic, mark a topic complete, mark an announcement read), each tested on one item with the owner's yes first. Never submit work.
- Keep request rates low. Cache results.
- Never commit session cookies, tokens, passwords, or `.env` files. Never print them in logs or chat.
- Each person uses the app only with their own Dal account, on their own phone. Your courses, grades and notes
  are never sent to a server or to anyone else (decision 0009). The one exception is decision 0036: if the person connects Google Calendar, the title, course code and due time of upcoming items go to their own Google account, as calendar events or, if they turn it on, Google Tasks (never grades or notes). The only other things that leave the phone go to PostHog
  (decision 0033): error reports (including a refused Brightspace request, as a fixed kind and a status number), always, and usage counts, only if the person allows them. Never add data about
  a course, grade or person to an event or an error report.
- Do not enter anyone's credentials anywhere. Each person signs in themself.
- What the API actually returns for Dal is recorded in `docs/guides/brightspace-api-findings.md`.

## Device testing
The test device is the owner's Samsung phone, which is also their daily phone. Before any `adb` tap,
check that the app is the focused window and take a fresh screenshot. Tap once, then check again.
Never press anything that sends or posts something.

## Stack (see docs/decisions for the reasons)
- React Native, TypeScript. Android first and the only tested target. iOS stays buildable but is not the
  focus, so keep Android-only code out of shared screens and logic (decision 0009)
- Expo modules and dev builds, but NOT Expo Router
- React Navigation 7 (static API). Move to 8 once it is stable, see decision 0007
- TanStack Query for fetched data, expo-sqlite for personal data (plain SQL, no Drizzle, see decision 0027)
- Zod to validate Brightspace responses
- Commit `android/` to the repo so leaving Expo later stays easy

## Commands
- Install: `npm install`
- Add an Expo-managed package: `npx expo install <package>` (ask first, see Working style)
- Start the dev server: `npm start`
- Type-check: `npm run typecheck`
- Check the project: `npx expo-doctor`
- Regenerate `android/` after changing `app.json`: `npx expo prebuild --platform android`
- Build a debug APK: `cd android && ./gradlew assembleDebug`
- Generate `ios/` (on a Mac, for an iPhone build, not the main focus): `npx expo prebuild --platform ios`, then open it in Xcode
- Build and install on a device or emulator: `npm run android` (only when the owner asks)
