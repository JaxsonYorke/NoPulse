// A grade item of a course, as the course's grade list names it.
export type GradeObjectSource = { id: string; name: string; weight?: number };

// The student's own value for one grade item. The feedback text itself is never kept, only whether there is any.
export type GradeValueSource = {
  id: string;
  points?: number;
  outOf?: number;
  // Brightspace's own text for the grade (for example "B+"), used when there are no points.
  displayed?: string;
  hasFeedback: boolean;
};

export type CourseGradeRow = {
  id: string;
  name: string;
  // Percent of the course grade. Null when Brightspace gives none.
  weight: number | null;
  // For example "18 / 20 · 90%". Empty when nothing is graded yet.
  valueText: string;
  hasFeedback: boolean;
  // The same value split for the Grades tab: "18 / 20" and its percent (null for a letter-only or points-only value).
  scoreText: string;
  percent: number | null;
  // Brightspace's own letter, when it gives one.
  givenLetter?: string;
  // True when the selected grading scheme leaves this item out (dropped, or not part of the scheme).
  isDropped?: boolean;
};

function trimNumber(value: number): string {
  return String(Math.round(value * 100) / 100);
}

// A letter grade such as "A-" or "F". When Brightspace gives one, that is what the student sees there, so it is what is shown.
export function isLetterGrade(text: string | undefined): text is string {
  return text !== undefined && /^[A-DF][+-]?$/.test(text.trim());
}

function valueTextOf(value: GradeValueSource | undefined): string {
  if (!value) return '';
  if (isLetterGrade(value.displayed)) return value.displayed.trim();
  if (value.points !== undefined && value.outOf !== undefined && value.outOf > 0) {
    const percent = Math.round((value.points / value.outOf) * 100);
    return `${trimNumber(value.points)} / ${trimNumber(value.outOf)} · ${percent}%`;
  }
  if (value.points !== undefined) return trimNumber(value.points);
  return value.displayed ?? '';
}

// One row per grade item, in the order Brightspace lists them, with the student's value when there is one.
export function buildCourseGrades(objects: GradeObjectSource[], values: GradeValueSource[]): CourseGradeRow[] {
  const valueById = new Map(values.map((value) => [value.id, value]));
  return objects.map((object) => {
    const value = valueById.get(object.id);
    return {
      id: object.id,
      name: object.name,
      weight: object.weight ?? null,
      valueText: valueTextOf(value),
      hasFeedback: value?.hasFeedback ?? false,
      scoreText:
        value && value.points !== undefined && value.outOf !== undefined && value.outOf > 0
          ? `${trimNumber(value.points)} / ${trimNumber(value.outOf)}`
          : '',
      percent:
        value && value.points !== undefined && value.outOf !== undefined && value.outOf > 0
          ? Math.round((value.points / value.outOf) * 100)
          : null,
      givenLetter: value && isLetterGrade(value.displayed) ? value.displayed.trim() : undefined,
    };
  });
}
