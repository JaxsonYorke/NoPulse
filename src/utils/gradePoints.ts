// Dalhousie's 4.3 scale as the design lists it (A+ 4.3, A 4.0, A- 3.7 down to D 1.0, F 0). UNVERIFIED against the registrar's
// page (master plan U8): graduate courses and some faculties may differ.
export const letters = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F'] as const;
const points = [4.3, 4.0, 3.7, 3.3, 3.0, 2.7, 2.3, 2.0, 1.7, 1.0, 0];

export function pointsFor(letter: string): number {
  const index = letters.indexOf(letter as (typeof letters)[number]);
  return index === -1 ? 0 : points[index];
}

// A letter one step up (direction -1) or down (+1) the scale, stopping at A+ and F.
export function stepLetter(letter: string, direction: 1 | -1): string {
  const index = letters.indexOf(letter as (typeof letters)[number]);
  if (index === -1) return letter;
  return letters[Math.max(0, Math.min(letters.length - 1, index + direction))];
}

// Grade point average weighted by credit hours. Null when there are no credits.
export function gradePointAverage(rows: { credit: number; letter: string }[]): number | null {
  const credits = rows.reduce((sum, row) => sum + row.credit, 0);
  if (credits === 0) return null;
  return rows.reduce((sum, row) => sum + row.credit * pointsFor(row.letter), 0) / credits;
}
