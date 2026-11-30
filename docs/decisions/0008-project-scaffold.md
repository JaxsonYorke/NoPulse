# 0008: Project scaffold

Date: 2026-11-30. Status: accepted. Placeholders need the owner to confirm.

## Decision
- Created with `create-expo-app` using the `blank-typescript` template (no Expo Router), then trimmed to Android only.
- Versions: Expo SDK 58 (`expo` 58.1.0), React Native 0.88.1, React 19.3.0, TypeScript 6.0.3 with `strict` on.
- Libraries: React Navigation 7 (native 7.5, native-stack 7.21, bottom-tabs 7.22), TanStack Query 5, Zod 4,
  `expo-sqlite`, `react-native-screens`, `react-native-safe-area-context`. Nothing else yet.
- Entry is `index.ts` and `App.tsx` at the repo root. Everything else lives in `src/`.
- `android/` is committed, as decision 0001 says. It includes the standard public Expo `debug.keystore`
  (password `android`), which is not a secret.

## Placeholders to confirm
In `app.json`: app name `NoPulse` and Android package id `com.jaxsonyorke.nopulse`. The package id is
hard to change after the app is installed on a phone, so settle it before the first install.

## Notes
- `app.json` is the source for the native settings. After changing it, run `npx expo prebuild --platform android`
  again. `expo-doctor` warns about this when `android/` is committed; the warning is expected.
- The app starts on `Main` (the tabs) because login does not exist yet. See `navigation/RootStack.tsx`.
- Release builds are still signed with the debug key. Set up a real release key before any release.
- Left out on purpose: the web view screen (needs `react-native-webview`), tests, lint, formatting.
