import { z } from 'zod';

import { learningEnvironmentApiVersion } from '../api/brightspaceConfig';
import { FormatError, HttpError, OfflineError } from '../api/brightspaceErrors';
import { Cached, cachedGet } from '../api/cachedGet';
import { getSubmissionTimes } from '../brightspaceWeb/pages/submissionHistoryPage';
import { readCache, writeCache } from '../db/apiCache';
import { Course } from '../types/course';
import { DueSource, lookAheadDays, overdueWindowDays } from '../utils/buildDueItems';
import { halifaxDayOffset } from '../utils/halifaxTime';

// What is due, read from Brightspace one course at a time (the cross-course calendar call answers 400 at Dal, so the app
// loops over the courses, 2 requests at once through the queue). Only the fields the app uses; Zod drops the rest.
// UNVERIFIED on Dal's data until run on the phone: the exact shapes below come from Brightspace's documented API and the
// field names in docs/guides/brightspace-api-findings.md. Both list calls are accepted as a plain array or as { Objects }.
export function listOf<T extends z.ZodType>(item: T) {
  return z.union([z.array(item), z.object({ Objects: z.array(item) }).transform((page) => page.Objects)]);
}

export const dropboxFolderSchema = z.object({
  Id: z.number(),
  Name: z.string(),
  DueDate: z.string().nullish(),
  // When the folder opens to the student (verified on Dal's data: Availability.StartDate and EndDate).
  Availability: z.object({ StartDate: z.string().nullish() }).nullish().catch(undefined),
  IsHidden: z.boolean().nullish(),
  // Links the folder to its grade, so a posted grade can show the work was handed in.
  GradeItemId: z.number().nullish(),
});

// The student's own grades. Only the id and whether a mark exists are used; the marks themselves are not read here.
export const gradeValuesSchema = z.object({
  GradeObjectIdentifier: z.union([z.string(), z.number()]),
  PointsNumerator: z.number().nullish(),
  // The instructor's written feedback. Only whether there is any is used. UNVERIFIED shape, so a different one reads as none.
  Comments: z.object({ Text: z.string().nullish(), Html: z.string().nullish() }).nullish().catch(undefined),
});

export const quizSchema = z.object({
  QuizId: z.number(),
  Name: z.string(),
  DueDate: z.string().nullish(),
  IsActive: z.boolean().nullish(),
  StartDate: z.string().nullish(),
  // When the quiz closes. Many quizzes at Dal have this but no DueDate (checked on 11 courses, 2026-12-16).
  EndDate: z.string().nullish(),
  // UNVERIFIED shapes (only the field names are verified), so anything unexpected reads as not given.
  SubmissionTimeLimit: z
    .object({ IsEnforced: z.boolean().nullish(), TimeLimitValue: z.number().nullish() })
    .nullish()
    .catch(undefined),
  AttemptsAllowed: z
    .object({ IsUnlimited: z.boolean().nullish(), NumberOfAttemptsAllowed: z.number().nullish() })
    .nullish()
    .catch(undefined),
});

// The student's own submissions for one folder. A submission with a date means it was handed in.
const submissionsSchema = z.array(
  z.object({
    Submissions: z.array(z.object({ SubmissionDate: z.string().nullish() })).nullish(),
  }),
);

// A calendar event an instructor added to the course. Events Brightspace makes for an assignment or quiz carry the item they
// belong to (AssociatedEntity), and those are already read from the dropbox and quizzes calls, so they are left out here.
// UNVERIFIED on Dal's data: the field names are from Brightspace's documented API.
const calendarEventSchema = z.object({
  CalendarEventId: z.number(),
  Title: z.string(),
  StartDateTime: z.string().nullish(),
  AssociatedEntity: z.object({ AssociatedEntityType: z.string().nullish() }).nullish(),
});

// Discussion topics sit inside forums, so the forums are read first and then each forum's topics. UNVERIFIED on Dal's data:
// the plan records a DueDate on topics, but the field and the topics call's shape are not checked in the app yet.
const forumSchema = z.object({ ForumId: z.number(), IsHidden: z.boolean().nullish() });
const topicSchema = z.object({
  TopicId: z.number(),
  Name: z.string(),
  DueDate: z.string().nullish(),
  IsHidden: z.boolean().nullish(),
});

const forumsPath = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}/discussions/forums/`;
const topicsPath = (courseId: string, forumId: number) =>
  `le/${learningEnvironmentApiVersion}/${courseId}/discussions/forums/${forumId}/topics/`;
const eventsPath = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}/calendar/events/`;
export const gradesPath = (courseId: string) =>
  `le/${learningEnvironmentApiVersion}/${courseId}/grades/values/myGradeValues/`;
export const foldersPath = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}/dropbox/folders/`;
export const quizzesPath = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}/quizzes/`;
const submissionsPath = (courseId: string, folderId: number) =>
  `le/${learningEnvironmentApiVersion}/${courseId}/dropbox/folders/${folderId}/submissions/`;

// Some courses have no assignments or quizzes tool, or do not let a student read it. That means nothing is due from that
// tool in that course, not that Today is broken. Any other failure (signed out, no connection, a changed shape) is thrown.
function isNotAvailable(error: unknown): boolean {
  return error instanceof HttpError && (error.status === 403 || error.status === 404);
}

export async function getOrEmpty<T>(path: string, schema: z.ZodType<T>, empty: T, cacheTag = ''): Promise<Cached<T>> {
  try {
    return await cachedGet(path, schema, cacheTag);
  } catch (error) {
    if (isNotAvailable(error)) {
      return { data: empty, fetchedAt: Date.now(), fromCache: false };
    }
    throw error;
  }
}

export function parseTime(text: string | null | undefined): number | undefined {
  if (!text) {
    return undefined;
  }
  const time = Date.parse(text);
  return Number.isNaN(time) ? undefined : time;
}

// The latest date among the student's submissions, or undefined when there is none.
function latestSubmissionTime(submissions: z.infer<typeof submissionsSchema>): number | undefined {
  const times = submissions
    .flatMap((entry) => entry.Submissions ?? [])
    .map((submission) => parseTime(submission.SubmissionDate))
    .filter((time): time is number => time !== undefined);
  return times.length > 0 ? Math.max(...times) : undefined;
}

// When the student submitted, or undefined. The API is asked first. Dal refuses it for some assignments (403), and then
// Brightspace's own submission history page is read instead (src/brightspaceWeb). If that page is refused or has changed
// shape (reported already), or there is no connection, the answer is "unknown", so Today still loads and the Done tick stays
// the person's own record.
export async function readSubmittedAt(
  courseId: string,
  folderId: number,
): Promise<{ submittedAt: number | undefined; fetchedAt: number; fromCache: boolean }> {
  try {
    const result = await cachedGet(submissionsPath(courseId, folderId), submissionsSchema);
    return { submittedAt: latestSubmissionTime(result.data), fetchedAt: result.fetchedAt, fromCache: result.fromCache };
  } catch (error) {
    // Offline with no saved copy (a refused call is never saved, and the web page is not saved either): the date is
    // unknown for now, not an error, so a screen can still show the rest from its saved answers.
    if (error instanceof OfflineError) {
      return { submittedAt: undefined, fetchedAt: Date.now(), fromCache: true };
    }
    if (!isNotAvailable(error)) {
      throw error;
    }
  }
  try {
    const times = await getSubmissionTimes(courseId, folderId);
    return { submittedAt: times.length > 0 ? Math.max(...times) : undefined, fetchedAt: Date.now(), fromCache: false };
  } catch (error) {
    if (isNotAvailable(error) || error instanceof FormatError) {
      return { submittedAt: undefined, fetchedAt: Date.now(), fromCache: false };
    }
    throw error;
  }
}

function isInRange(dueAt: number, now: number, lookBackDays: number): boolean {
  const dayOffset = halifaxDayOffset(dueAt, now);
  return dayOffset >= -lookBackDays && dayOffset <= lookAheadDays;
}

type CourseResult = { sources: DueSource[]; fetchedAt: number; fromCache: boolean };

async function readCourse(course: Course, now: number, lookBackDays: number): Promise<CourseResult> {
  const [folders, quizzes, events, grades] = await Promise.all([
    getOrEmpty(foldersPath(course.id), listOf(dropboxFolderSchema), []),
    getOrEmpty(quizzesPath(course.id), listOf(quizSchema), []),
    getOrEmpty(eventsPath(course.id), listOf(calendarEventSchema), []),
    getOrEmpty(gradesPath(course.id), listOf(gradeValuesSchema), []),
  ]);
  const gradedIds = new Set(
    grades.data.filter((grade) => grade.PointsNumerator != null).map((grade) => String(grade.GradeObjectIdentifier)),
  );
  const forums = await getOrEmpty(forumsPath(course.id), listOf(forumSchema), []);
  const visibleForums = forums.data.filter((forum) => !forum.IsHidden);
  const topicResults = await Promise.all(
    visibleForums.map((forum) => getOrEmpty(topicsPath(course.id, forum.ForumId), listOf(topicSchema), [])),
  );
  const sources: DueSource[] = [];

  // Submissions are asked for only on folders that matter, to keep the number of requests down.
  const dueFolders = folders.data.flatMap((folder) => {
    const dueAt = parseTime(folder.DueDate);
    return dueAt !== undefined && !folder.IsHidden && isInRange(dueAt, now, lookBackDays) ? [{ folder, dueAt }] : [];
  });
  const submissionResults = await Promise.all(dueFolders.map(({ folder }) => readSubmittedAt(course.id, folder.Id)));
  dueFolders.forEach(({ folder, dueAt }, index) => {
    sources.push({
      id: `assignment:${course.id}:${folder.Id}`,
      title: folder.Name,
      type: 'assignment',
      courseId: course.id,
      dueAt,
      startsAt: parseTime(folder.Availability?.StartDate),
      submittedAt: submissionResults[index].submittedAt,
      // Dal refuses the submissions call for some assignments (403), so a posted grade is the other proof of hand-in.
      isGraded: folder.GradeItemId != null && gradedIds.has(String(folder.GradeItemId)),
    });
  });

  for (const quiz of quizzes.data) {
    // A quiz with no due date but a closing date is due when it closes, so it is not left off Today.
    const dueAt = parseTime(quiz.DueDate) ?? parseTime(quiz.EndDate);
    if (dueAt !== undefined && quiz.IsActive !== false && isInRange(dueAt, now, lookBackDays)) {
      sources.push({
        id: `quiz:${course.id}:${quiz.QuizId}`,
        title: quiz.Name,
        type: 'quiz',
        courseId: course.id,
        dueAt,
        startsAt: parseTime(quiz.StartDate),
      });
    }
  }

  topicResults.forEach((result, index) => {
    for (const topic of result.data) {
      const dueAt = parseTime(topic.DueDate);
      if (dueAt !== undefined && !topic.IsHidden && isInRange(dueAt, now, lookBackDays)) {
        sources.push({
          id: `discussion:${course.id}:${visibleForums[index].ForumId}:${topic.TopicId}`,
          title: topic.Name,
          type: 'discussion',
          courseId: course.id,
          dueAt,
        });
      }
    }
  });

  for (const event of events.data) {
    const startAt = parseTime(event.StartDateTime);
    if (
      startAt !== undefined &&
      !event.AssociatedEntity?.AssociatedEntityType &&
      isInRange(startAt, now, lookBackDays)
    ) {
      sources.push({
        id: `event:${course.id}:${event.CalendarEventId}`,
        title: event.Title,
        type: 'event',
        courseId: course.id,
        dueAt: startAt,
      });
    }
  }

  const results = [folders, quizzes, events, grades, forums, ...topicResults, ...submissionResults];
  return {
    sources,
    fetchedAt: Math.min(...results.map((result) => result.fetchedAt)),
    fromCache: results.some((result) => result.fromCache),
  };
}

// The assembled list is saved under one key per set of courses, so Today can show it at once next time while the fresh
// requests run (they take several seconds). It is cleared with the rest of the saved answers at sign-out.
const savedKey = (courseIds: string[], lookBackDays: number) =>
  `local:due-sources:${lookBackDays}:${[...courseIds].sort().join(',')}`;

export async function readSavedDueSources(
  courseIds: string[],
  lookBackDays: number = overdueWindowDays,
): Promise<Cached<DueSource[]> | null> {
  const saved = await readCache(savedKey(courseIds, lookBackDays));
  if (!saved) {
    return null;
  }
  try {
    return { data: JSON.parse(saved.body) as DueSource[], fetchedAt: saved.fetchedAt, fromCache: true };
  } catch {
    return null;
  }
}

// Everything due across the given courses (Today passes the pinned ones). Hidden, past and closed courses are skipped. The
// requests go through the queue, so asking for every course at once is still 2 at a time.
// `lookBackDays` is 14 normally and 90 when the person turns on the Past switch (more requests, so only then).
export async function getDueSources(
  courses: Course[],
  now: number = Date.now(),
  lookBackDays: number = overdueWindowDays,
): Promise<Cached<DueSource[]>> {
  const openCourses = courses.filter((course) => course.canOpen && !course.isPast && !course.isHidden);
  const results = await Promise.all(openCourses.map((course) => readCourse(course, now, lookBackDays)));
  const data = results.flatMap((result) => result.sources);
  await writeCache(
    savedKey(
      openCourses.map((course) => course.id),
      lookBackDays,
    ),
    JSON.stringify(data),
  );
  return {
    data,
    fetchedAt: results.length > 0 ? Math.min(...results.map((result) => result.fetchedAt)) : now,
    fromCache: results.some((result) => result.fromCache),
  };
}
