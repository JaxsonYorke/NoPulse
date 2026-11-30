# 0005: Organize code by type, name files by role

Date: 2026-11-30. Status: accepted.

## Decision
Group code by what kind of thing it is (`screens/`, `components/`, `hooks/`, `api/`, ...).
Components and screens use PascalCase file names. Everything else uses camelCase.

## Reasons
Owner preference: simple to find things when you know what kind of thing you are looking for.

## Trade-off
As the app grows, one feature's files spread across several folders. If that becomes annoying,
a new decision file can move to a feature-based layout.
