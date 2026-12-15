import { z } from 'zod';

import { learningEnvironmentApiVersion } from '../api/brightspaceConfig';
import { Cached } from '../api/cachedGet';
import { Course } from '../types/course';
import { GradeObjectSource, GradeValueSource } from '../utils/buildCourseGrades';
import { getOrEmpty, listOf } from './dueRepository';

// One course's grade items and the student's own values (the Course page's Grades tab). Only the fields the app uses.
// Weights are readable for students (checked 2026-11-30). Comments is only tested for text, never kept.
const gradeObjectSchema = z.object({
  Id: z.number(),
  Name: z.string(),
  Weight: z.number().nullish(),
});

const gradeValueSchema = z.object({
  GradeObjectIdentifier: z.union([z.string(), z.number()]),
  PointsNumerator: z.number().nullish(),
  PointsDenominator: z.number().nullish(),
  DisplayedGrade: z.string().nullish(),
  Comments: z.unknown().nullish(),
});

const objectsPath = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}/grades/`;
const valuesPath = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}/grades/values/myGradeValues/`;

function hasText(comments: unknown): boolean {
  if (typeof comments === 'string') return comments.trim() !== '';
  if (comments && typeof comments === 'object' && 'Text' in comments) {
    const text = (comments as { Text?: unknown }).Text;
    return typeof text === 'string' && text.trim() !== '';
  }
  return false;
}

export async function getCourseGrades(
  course: Course,
): Promise<Cached<{ objects: GradeObjectSource[]; values: GradeValueSource[] }>> {
  const [objects, values] = await Promise.all([
    getOrEmpty(objectsPath(course.id), listOf(gradeObjectSchema), [], 'course'),
    getOrEmpty(valuesPath(course.id), listOf(gradeValueSchema), [], 'course'),
  ]);
  return {
    data: {
      objects: objects.data.map((object) => ({
        id: String(object.Id),
        name: object.Name,
        weight: object.Weight ?? undefined,
      })),
      values: values.data.map((value) => ({
        id: String(value.GradeObjectIdentifier),
        points: value.PointsNumerator ?? undefined,
        outOf: value.PointsDenominator ?? undefined,
        displayed: value.DisplayedGrade ?? undefined,
        hasFeedback: hasText(value.Comments),
      })),
    },
    fetchedAt: Math.min(objects.fetchedAt, values.fetchedAt),
    fromCache: objects.fromCache || values.fromCache,
  };
}
