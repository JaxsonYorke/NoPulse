# 0021: A root-level offline bar, and zoom and bar lock in the file viewer

Date: 2026-12-08. Status: accepted as designs. None of this is built yet. It follows decisions 0013 and 0020.

## Decisions
- **The offline pill lives at the root of the app**, not in each screen. A connectivity hook at the root decides whether the phone is offline.
  When it is, the floating pill (cloud icon, "Offline · saved 12 min ago", Retry) shows over every screen, and goes away when the connection
  returns. Offline means no connection, or Brightspace cannot be reached.
- **Documents, slides, images, spreadsheets and PDFs zoom** in the file viewer: pinch and double tap in the app, with a small floating control
  (−, level, +, fit) shown over the file. In a document, zoom changes the text size and reflows.
- **A lock in the file viewer's bottom bar** keeps the bars on the screen when they would otherwise hide on a tap.

## Still open
- Which connectivity library (Expo's `expo-network` or `@react-native-community/netinfo`), to be decided before building. Nothing is added
  without asking.
- Whether the pill should hide on screens that work fully offline.

## Where to see it
`docs/design/index.html`: the **Pretend offline** switch (top right), `OfflineNotice`, and `screens/course/FileViewerScreen`.
