# 0007: Start on React Navigation 7, move to 8 when it is stable

Date: 2026-11-30. Status: accepted. Adds to 0002.

## Decision
Build on React Navigation 7 with the static API (as in 0002). Consider moving to version 8 once it is
released as stable.

## Reasons
- As of 2026-11-30 version 8 is still alpha, and its docs warn the API may change.
- Version 8 needs React Native 0.83 or later, Expo SDK 55 or later, the new architecture, and a dev build.
- Version 8 defaults to native bottom tabs and infers route types, both useful for this app, so the move
  is worth making later.

## Revisit when
React Navigation 8 reaches a stable release.
