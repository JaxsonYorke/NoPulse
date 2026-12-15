import { CourseSummary } from '../types/course';
import { GradeCourse, GradeItem } from '../types/gradeCourse';
import { GradeObjectSource, GradeValueSource } from './buildCourseGrades';

// The standing of one course from what Brightspace gave: only items with a mark count, so it is the standing so far.
// With a weight on every marked item (Brightspace's, or one the person typed in, by item id in `weightOverrides`) it is the
// weighted average, scaled by the weights of the marked items. Otherwise it is a plain average, shown as an estimate.
// UNVERIFIED against a syllabus (master plan U8). Items inside a category may carry weights that are relative to the category.
export function buildGradeCourse(
  course: CourseSummary,
  objects: GradeObjectSource[],
  values: GradeValueSource[],
  weightOverrides: Record<string, number> = {},
): GradeCourse | null {
  const valueById = new Map(values.map((value) => [value.id, value]));
  const items: GradeItem[] = [];
  for (const object of objects) {
    const value = valueById.get(object.id);
    if (!value || value.points === undefined || value.outOf === undefined || value.outOf <= 0) continue;
    items.push({
      key: object.id,
      name: object.name,
      score: Math.round(value.points * 100) / 100,
      outOf: Math.round(value.outOf * 100) / 100,
      percent: Math.round((value.points / value.outOf) * 100),
      weight: weightOverrides[object.id] ?? object.weight ?? null,
      // Brightspace does not say what is new to the student, so nothing is marked new.
      isNew: false,
    });
  }
  if (items.length === 0) return null;

  const weighted = items.filter((item) => item.weight !== null && item.weight > 0);
  const isWeighted = weighted.length === items.length;
  const weightSum = weighted.reduce((sum, item) => sum + (item.weight as number), 0);
  const percent = isWeighted
    ? weighted.reduce((sum, item) => sum + (item.weight as number) * (item.score / item.outOf) * 100, 0) / weightSum
    : items.reduce((sum, item) => sum + (item.score / item.outOf) * 100, 0) / items.length;
  return { course, items, percent: Math.round(percent), isWeighted };
}
