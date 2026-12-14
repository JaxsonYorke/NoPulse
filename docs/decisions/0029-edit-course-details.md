# 0029: Edit a course's details by hand

Date: 2026-12-09. Status: accepted. Built on Courses (hold menu → Edit details). Pin, Hide and the Course page entry are not built yet.

## Decision
- Holding a course (Courses) opens the hold menu: **Pin**, **Hide**, **Edit details**, **Change colour**, **Open course**. Pin and Hide live
  only here. The Course page ⋯ menu also has **Edit details**.
- **Edit details** is a bottom sheet with: nickname, title, course code, term, "Count this as a past course", and a link to the colour sheet.
- The owner's values win over Brightspace's and over what `parseCourseName` read from the name. An empty box means "follow Brightspace".
  "Use Brightspace's" clears all of them. Brightspace itself is never changed (decision 0009).
- The nickname, when set, is shown in place of the title. The code and the term follow the other boxes.

## Why
Not every course name follows the same pattern, so the parser (decision 0028 note in `brightspace-api-findings.md`) will sometimes be wrong or find
nothing. A manual override fixes any one course without making the parser cleverer.

## Storage (when built)
Columns on `course_prefs` (`nickname`, `title_override`, `code_override`, `term_override`, `past_override`), merged in `courseRepository` over the
parsed values. Needs a new dated migration.

## Open
- Whether the code override should also affect search and grouping by code (probably yes, since the repository supplies one `Course`).
