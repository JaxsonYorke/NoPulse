# 0012: Ionicons as the icon library

Date: 2026-11-30. Status: accepted as a choice. The package is not added to the app yet.

## Decision
The app's icons come from **Ionicons**. It was compared with Lucide and Material Icons in the design viewer
(`docs/design/index.html`, Design system page).

## Reasons
- Most icons have an outline form and a filled twin, so the active tab can be shown properly.
- It looks the same on Android and iPhone, which matters because iOS stays buildable (decision 0009).
- It is MIT licensed.
- Lucide has no filled forms. The Material Icons pack is listed as no longer maintained upstream in the
  `react-native-vector-icons` README.

## How it gets into the app (not done)
- Expo has moved away from `@expo/vector-icons` (Expo's post of 2026-06-09). It is not installed in this project.
  Expo's replacement is one package per icon set from the `@react-native-vector-icons` scope.
- So the app would add one package, `@react-native-vector-icons/ionicons`, used as
  `<Ionicons name="notifications-outline" size={24} color={...} />`. For a development build Expo recommends the
  static import with a plugin entry in `app.json`, then `npx expo prebuild`, which changes `android/`.
- **Adding it needs the owner's approval** (AGENTS.md) and is done with the first screen that needs an icon. Do not
  also install `@expo/vector-icons`: mixing the two can show empty squares, and `npx expo-doctor` warns about it.
- The icon names the viewer uses are Ionicons names (for example `notifications-outline` and `notifications`).

## Revisit when
The icons are first used in the real app, or a needed icon does not exist in Ionicons.
