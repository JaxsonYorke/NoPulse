# AGENTS.md

Instructions for AI coding tools (and a quick summary for humans) working in this repo.

## What this project is
A personal Android app, built with React Native, that talks to Dalhousie's Brightspace through the
same web session the owner already logs in with. It replaces the Pulse app. See `docs/` for details.

## The most important rule
The owner is building this partly to practice, and will extend it by hand without AI. Every choice
should favor code a learner can read and change. When in doubt, pick the simpler and more obvious option.

## Working style
- Ask before making structural decisions (folders, new libraries, new patterns). Do not decide silently.
- Explain what you changed and why, in plain language.
- Make small changes. One idea per change, and keep files short.
- Do not add a dependency without asking first. Say what it does and what the plain alternative is.
- Update the docs in the same change when you alter behavior, structure, or a decision.

## Code rules
- Follow `docs/guides/code-conventions.md` for folders and naming. Summary:
  - Organized by type: `screens/`, `components/`, `hooks/`, `api/`, and so on.
  - Components and screens: PascalCase files (`CourseList.tsx`). Everything else: camelCase (`getCourses.ts`).
- Names must say what a thing is or does. No abbreviations, no clever names.
- Comments explain why, not what.
- TypeScript everywhere. Avoid `any`.

## Safety rules for Brightspace
- Read-only requests only, unless the owner explicitly approves a specific write.
- Keep request rates low. Cache results.
- Never commit session cookies, tokens, passwords, or `.env` files. Never print them in logs.
- This app is for the owner's own account only.

## Stack (see docs/decisions for the reasons)
- React Native (Android only for now), TypeScript
- Expo modules and dev builds, but NOT Expo Router
- React Navigation 7 (static API)
- TanStack Query for fetched data, expo-sqlite with Drizzle for personal data
- Zod to validate Brightspace responses
- Commit `android/` to the repo so leaving Expo later stays easy

## Commands
To be filled in once the project is scaffolded.
