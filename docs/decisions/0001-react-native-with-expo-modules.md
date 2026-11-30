# 0001: React Native, using Expo modules but not depending on Expo

Date: 2026-11-30. Status: accepted.

## Decision
Build with React Native for Android only. Use Expo's dev builds and device modules (calendar,
notifications, sqlite, secure storage), but do not use Expo Router, Expo Go, or Expo cloud services.

## Reasons
- Expo modules are open source and work in a normal React Native project.
- Device features (calendar, notifications) are the part of this app where Expo saves the most work.
- Owner wants to stay free to leave Expo later.

## Keeping the exit open
- Commit `android/` after the first prebuild.
- Wrap device modules in our own small files (calendar, notifications, secure storage) so one can be swapped alone.
- Avoid Expo-only services (EAS Update, Expo push).

## Alternatives considered
Bare React Native CLI (more setup, no gain here), Flutter, native Kotlin with Compose
(best widgets, but leaves the JavaScript ecosystem).
