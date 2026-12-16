// The lowest percent each letter needs on Dalhousie's scale (the same scale as letterGrade).
export const targetLetters = ['A+', 'A', 'A-', 'B+', 'B'] as const;
export type TargetLetter = (typeof targetLetters)[number];
const minimumPercent: Record<TargetLetter, number> = { 'A+': 90, A: 85, 'A-': 80, 'B+': 77, B: 73 };

export type WhatDoINeed = {
  // The average needed on everything still to be graded. Can be over 100 (out of reach) or 0 or less (already there).
  neededPercent: number;
  remainingWeight: number;
};

type GradedPart = { weight: number; percent: number };

// What the student must average on the work still to come to finish on a target letter. `graded` is each marked item's weight
// (percent of the course) and its mark; `totalWeight` is every item's weight added up. Null when nothing is left to be graded.
// UNVERIFIED against a syllabus, like the standing itself (master plan U8): it trusts the weights Brightspace gives.
export function whatDoINeed(graded: GradedPart[], totalWeight: number, target: TargetLetter): WhatDoINeed | null {
  const gradedWeight = graded.reduce((sum, part) => sum + part.weight, 0);
  const remainingWeight = totalWeight - gradedWeight;
  if (remainingWeight <= 0.0001) return null;
  const earned = graded.reduce((sum, part) => sum + (part.weight * part.percent) / 100, 0);
  const neededPercent = ((minimumPercent[target] / 100) * totalWeight - earned) / (remainingWeight / 100);
  return { neededPercent: Math.round(neededPercent), remainingWeight: Math.round(remainingWeight) };
}

// The default target: the lowest letter in the picker that is above where the student stands now, else the top letter.
export function defaultTarget(currentPercent: number): TargetLetter {
  const above = [...targetLetters].reverse().find((letter) => minimumPercent[letter] > currentPercent);
  return above ?? 'A+';
}
