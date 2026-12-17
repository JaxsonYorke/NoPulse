import { z } from 'zod';

import { GradeObjectSource, GradeValueSource } from '../utils/buildCourseGrades';

// A grading scheme is how a syllabus says the course mark is built: parts with a weight, each linked to the Brightspace grade
// items it covers. A course can have several (for example "Midterm counts" and "Midterm dropped"). Saved per course on the phone.
export type SchemeComponent = {
  id: string;
  name: string;
  // Percent of the course mark.
  weight: number;
  // Brightspace grade item ids this part covers. The weight is shared equally between them.
  itemIds: string[];
  // Count only the best N marks of the linked items (for example "best 4 of 5 quizzes"). Empty: all of them count.
  bestOf?: number;
};

export type GradeScheme = { id: string; name: string; components: SchemeComponent[] };

export type CourseSchemes = { schemes: GradeScheme[]; selectedId: string };

const schemesSchema = z.object({
  selectedId: z.string(),
  schemes: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      components: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          weight: z.number(),
          itemIds: z.array(z.string()),
          bestOf: z.number().optional(),
        }),
      ),
    }),
  ),
});

export function schemesKey(courseId: string): string {
  return `gradeSchemes-${courseId}`;
}

// The saved text back into schemes; anything odd (or nothing saved) gives null so the course falls back to Brightspace's weights.
export function parseCourseSchemes(text: string | null | undefined): CourseSchemes | null {
  if (!text) return null;
  try {
    const parsed = schemesSchema.safeParse(JSON.parse(text));
    return parsed.success && parsed.data.schemes.length > 0 ? parsed.data : null;
  } catch {
    return null;
  }
}

export function selectedSchemeOf(saved: CourseSchemes | null): GradeScheme | null {
  if (!saved) return null;
  return saved.schemes.find((scheme) => scheme.id === saved.selectedId) ?? saved.schemes[0] ?? null;
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export type SchemeItem = { id: string; percent: number | null };

export type ResolvedScheme = {
  // Weight to use for each linked grade item (by id).
  weights: Record<string, number>;
  // Grade items the scheme leaves out: not linked to any part, or a lower mark beyond "best N".
  excludedIds: Set<string>;
};

// Turns a scheme into one weight per grade item. A part's weight is shared equally between the items it counts. With "best N",
// only the N highest marks count (items with no mark yet keep their place). Items in no part are left out entirely.
export function resolveScheme(scheme: GradeScheme, items: SchemeItem[]): ResolvedScheme {
  const weights: Record<string, number> = {};
  const linked = new Set<string>();
  const excludedIds = new Set<string>();
  const percentById = new Map(items.map((item) => [item.id, item.percent]));

  for (const component of scheme.components) {
    const present = component.itemIds.filter((id) => percentById.has(id));
    present.forEach((id) => linked.add(id));
    if (present.length === 0) continue;
    let counted = present;
    const limit =
      component.bestOf && component.bestOf > 0 ? Math.min(component.bestOf, present.length) : present.length;
    if (limit < present.length) {
      const marked = present
        .filter((id) => percentById.get(id) !== null)
        .sort((a, b) => (percentById.get(b) as number) - (percentById.get(a) as number));
      if (marked.length > limit) {
        const dropped = new Set(marked.slice(limit));
        dropped.forEach((id) => excludedIds.add(id));
        counted = present.filter((id) => !dropped.has(id));
      }
    }
    const share = component.weight / limit;
    counted.forEach((id) => {
      weights[id] = Math.round(share * 100) / 100;
    });
  }
  for (const item of items) if (!linked.has(item.id)) excludedIds.add(item.id);
  return { weights, excludedIds };
}

// What a candidate line of the syllabus looks like: a name and a percent.
export type SchemeCandidate = { name: string; weight: number; line: string; isTotal: boolean };

const monthWord = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
const datePattern = new RegExp(`\\b${monthWord}\\s+\\d{1,2}(?:,?\\s+\\d{4})?\\b|\\b\\d{1,2}\\s+${monthWord}\\b`, 'gi');

function cleanName(text: string): string {
  return text
    .replace(datePattern, ' ')
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
    .replace(/\s\|\s/g, ' ')
    .replace(/^\s*[|•●▪◦o]\s+/, '')
    .replace(/^[\s\-–—:•*·|(\d.)]+(?=[A-Za-z])/, '')
    .replace(/\b(weight|worth|value|due)\b/gi, ' ')
    .replace(/[\s:–—\-(|,.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const headingPattern =
  /evaluat|grading|grade breakdown|grade distribution|assessment|marking|course mark|course grade|basis of|weight/i;

// Looks through the syllabus lines for "name … 25%" pieces, starting at a grading heading (or the whole text when none is found).
// Only suggestions: the person reviews and fixes them. Several percents on one line (a table row with names between) are split.
export function parseSchemeCandidates(lines: string[]): SchemeCandidate[] {
  const start = lines.findIndex((line) => headingPattern.test(line) && line.length < 80);
  const region = lines.slice(start === -1 ? 0 : start, start === -1 ? undefined : start + 60);
  const found: SchemeCandidate[] = [];
  for (const line of region) {
    const percents = [...line.matchAll(/(\d{1,3}(?:\.\d+)?)\s*%/g)];
    if (percents.length === 0) continue;
    let previousEnd = 0;
    for (const match of percents) {
      const index = match.index ?? 0;
      const name = cleanName(line.slice(previousEnd, index));
      previousEnd = index + match[0].length;
      const weight = Number(match[1]);
      if (!name || !(weight > 0) || weight > 100) continue;
      found.push({ name, weight, line: line.trim(), isTotal: weight === 100 });
    }
  }
  return found;
}

// Lines that talk about another way of working out the mark (dropping, replacing, best of …), shown so the person can build a
// second scheme from them. Never turned into weights automatically.
export function findSchemeHints(lines: string[]): string[] {
  const start = lines.findIndex((line) => headingPattern.test(line) && line.length < 80);
  const region = lines.slice(start === -1 ? 0 : start, start === -1 ? undefined : start + 80);
  return region.filter((line) =>
    /\b(drop|dropped|replace|replaced|instead|lowest|best \d|best of|whichever|higher of|exempt|re-?weigh|reallocat|redistribut)/i.test(
      line,
    ),
  );
}

const stopWords = new Set(['the', 'and', 'of', 'a', 'an', 'for', 'to', 'in', 'on']);

function tokensOf(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((token) => token && !stopWords.has(token))
    .map((token) => (token.length > 3 && token.endsWith('s') ? token.slice(0, -1) : token));
}

// Grade items whose name contains every word (and number) of a part's name, for example "Progress Report 1" and
// "Progress Report #1". A plural generic name such as "Assignments" matches items with "assignment" in them. A guess to start from.
export function suggestItemIds(componentName: string, items: { id: string; name: string }[]): string[] {
  const wanted = tokensOf(componentName);
  if (wanted.length === 0) return [];
  return items
    .filter((item) => {
      const have = new Set(tokensOf(item.name));
      return wanted.every((token) => have.has(token));
    })
    .map((item) => item.id);
}

export function totalWeight(scheme: GradeScheme): number {
  return Math.round(scheme.components.reduce((sum, component) => sum + (component.weight || 0), 0) * 100) / 100;
}

// The selected scheme of a course applied to its grade items and the student's values, or null when the course has no scheme.
export function resolveSelectedScheme(
  saved: CourseSchemes | null,
  objects: GradeObjectSource[],
  values: GradeValueSource[],
): (ResolvedScheme & { name: string }) | null {
  const scheme = selectedSchemeOf(saved);
  if (!scheme) return null;
  const valueById = new Map(values.map((value) => [value.id, value]));
  const items: SchemeItem[] = objects.map((object) => {
    const value = valueById.get(object.id);
    const hasPoints = value?.points !== undefined && value?.outOf !== undefined && value.outOf > 0;
    return { id: object.id, percent: hasPoints ? ((value!.points as number) / (value!.outOf as number)) * 100 : null };
  });
  return { ...resolveScheme(scheme, items), name: scheme.name };
}
