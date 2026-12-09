# Code conventions

These rules exist so the code stays consistent when the owner and AI both work in it.

## Folder layout (organized by type)
```
src/
  screens/       one file per full-screen view (TodayScreen.tsx)
  components/    reusable pieces used by screens, grouped by kind (see below)
  hooks/         reusable logic that uses React (useCourses.ts)
  repository/    what the app knows about each thing (courseRepository.ts), see below
  api/           the plumbing for talking to Brightspace (brightspaceGet.ts, errors, queue, cache)
  db/            local database: setup, dated migrations in db/migrations/, and the cache
  navigation/    the navigator setup and route names
  utils/         small plain helper functions (formatDueDate.ts)
  types/         shared TypeScript types (course.ts)
```
### components/ by kind (decision 0028)
- `ui/`: small building blocks with no screen meaning (Icon, buttons, Pill, Chip, skeletons).
- `layout/`: the frame of a screen (ScreenContainer, TopBar, CenteredMessage, OfflineNotice, FakeDataBanner).
- `overlays/`: things drawn over a screen (BottomSheet, Menu, ConfirmDialog, RowSheet, CourseColourSheet).
- `rows/`: every row or card that shows one item (CourseCard, DueItemRow, AnnouncementRow, SettingsRow).
- `views/`: bigger ways to show a whole list (CalendarView, TimelineView).
A new component goes in the folder that says what it *is*, not which screen uses it.

### repository/ (decision 0028)
One file per thing the app knows about, named `<thing>Repository.ts` (`courseRepository.ts`, `userRepository.ts`), with plain exported
functions (`getCourses`, `getWhoAmI`). A repository file holds that thing's Zod schema, asks `api/` (and later `db/`) for the data, and
**returns the app's own types** (`Course`), never Brightspace's raw shape. Hooks call repositories. Screens and hooks never use `api/` or
`db/` directly, and `api/` never imports from `repository/`.

This layout was settled in decision 0028. File names inside `src/` beyond these folders are still open, see `plans/open-questions.md`.

## Naming
- Components and screens: PascalCase file and function name. `CourseList.tsx`, `TodayScreen.tsx`.
- Everything else: camelCase file name. `getCourses.ts`, `formatDueDate.ts`.
- Hooks start with `use`. `useCourses.ts`.
- Functions are verbs (`getCourses`, `formatDueDate`). Values are nouns (`courseList`).
- No abbreviations unless everyone knows them (`id` is fine, `crsLst` is not).
- Folders are lowercase.

## Writing code
- Short files, short functions, one job each.
- Comments say why something is done, not what the code does.
- Prefer plain, obvious code over clever code.

## Files that must never be committed
Session cookies, tokens, passwords, and `.env` files.
