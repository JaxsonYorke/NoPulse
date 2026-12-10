# 0028: Repository folder, dated migrations, and grouped components

Date: 2026-12-09. Status: accepted (the owner chose these). Refines 0005 (code organised by type) and 0027.

## Decisions
- **`src/repository/`** holds what the app knows about each thing, one file per thing with plain functions (`courseRepository.ts`,
  `userRepository.ts`). Each holds its Zod schema, uses `api/` (and later `db/`) and returns the app's own types. `src/api/` keeps only the
  plumbing: `brightspaceGet`, the typed errors, the request queue, the cache wrapper, the config, the query client and the raw "who am I"
  request. Hooks call repositories. `api/` never imports from `repository/`.
- **Dated migrations**: `src/db/migrations/YYYY-MM-DD-NN-name.ts`, each exporting `{ name, sql }`, listed in `migrations/index.ts`. A
  `schema_migrations` table records which names have run, so two branches adding migrations merge safely.
- **`src/components/` is grouped by kind**: `ui/`, `layout/`, `overlays/`, `rows/`, `views/` (no feature folders).

## Why
The owner works on branches next to AI work. Names, not counters, avoid migration clashes, and one place per thing (the repository) is the
natural home for merging Brightspace data with the owner's own data later (colours, pins).

## Open
Whether a repository file gets split into a folder when a thing grows (Today merges three sources). Decide when that happens.
