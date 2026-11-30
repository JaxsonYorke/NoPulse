# Code conventions

These rules exist so the code stays consistent when the owner and AI both work in it.

## Folder layout (organized by type)
```
src/
  screens/       one file per full-screen view (TodayScreen.tsx)
  components/    reusable pieces used by screens (CourseCard.tsx)
  hooks/         reusable logic that uses React (useCourses.ts)
  api/           talking to Brightspace (getCourses.ts)
  db/            local database setup and tables
  navigation/    the navigator setup and route names
  utils/         small plain helper functions (formatDueDate.ts)
  types/         shared TypeScript types (course.ts)
```
This layout is a first proposal. Final folder names are still open, see `plans/open-questions.md`.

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
