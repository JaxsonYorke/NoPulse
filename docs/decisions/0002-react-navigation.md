# 0002: React Navigation instead of Expo Router

Date: 2026-11-30. Status: accepted.

## Decision
Use React Navigation 7 with the static API, not Expo Router.

## Reasons
- Navigation is declared in one explicit place instead of being implied by file names.
- Works with or without Expo.
- Looks and performs the same as Expo Router, since both use the same native screens underneath.

## Trade-off
Deep links need a separate `linking` setup. The static API can generate most of it.
