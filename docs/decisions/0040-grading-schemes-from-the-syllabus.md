# 0040: Grading schemes, read from the syllabus and checked by the person

Date: 2026-12-16. Status: accepted (the owner asked for it, top priority).

## Why
Brightspace's weights are often missing or lumped ("Assignments"), and professors word their schemes differently: per-assignment
weights, a dropped midterm, sometimes two schemes. So the app suggests, the person decides.

## What a scheme is
A course can have several schemes. Each is a list of parts: a name, a weight, the Brightspace grade items it covers, and
optionally "count only the best N". A part's weight is split equally over its marked items (best N keeps the top N). Items
linked to no part are not counted ("Not counted" pill). Saved as JSON per course in the settings table, key
`gradeSchemes-<course id>` (no migration). Code: `src/grades/gradeScheme.ts` (tested in `gradeScheme.test.ts`).

## Where it shows
- Course page, Grades tab: scheme tabs at the top, an Edit button, or "Set up scheme" when none exist. The chosen tab is the
  one the whole app uses for that course.
- Grades screen and GPA: use the chosen scheme, with a small "Scheme: name" label and no selector.
- Editor: `GradeSchemeScreen` (route `GradeScheme`). "Read the syllabus" extracts the text on the phone (pdf.js in a hidden web
  view, `useSyllabusReader`), lists lines with a percent as suggestions (Add / Add all except totals) and lines that mention a
  drop or replacement as hints only. Linking to grade items is suggested by matching words, never silent. Nothing is converted
  to weights automatically for a dropped mark: the person enters those weights in a new scheme ("Copy as a new scheme").

## Limits
- A scanned PDF has no text layer: the screen says so and the parts are added by hand. OCR would need a new dependency (ask first).
- The syllabus is read on the phone and nothing about it is sent anywhere (decision 0009).
