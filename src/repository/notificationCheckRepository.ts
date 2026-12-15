import { z } from 'zod';

import { learningEnvironmentApiVersion } from '../api/brightspaceConfig';
import { HttpError, OfflineError, SignedOutError } from '../api/brightspaceErrors';
import { brightspaceGet } from '../api/brightspaceGet';
import { showNotificationNow } from '../api/localNotifications';
import { countLoggedSince, forgetSeen, insertLoggedNotification, markSeen, readSeenKeys } from '../db/notificationLog';
import { readNotificationSettings } from '../db/notificationSettings';
import { Course } from '../types/course';
import { baselineKey, decideNewNotifications, FoundThing } from '../utils/decideNewNotifications';
import { applyCoursePrefs, getCoursePrefs, getCourses } from './courseRepository';

// The background check (phase 6): looks in each pinned course for new announcements, posted grades and new feedback, and
// posts a notification for what is new. It never reads or stores a grade's value, only that one exists (decision 0013).
// Announcements have no read flag at Dal, so "new" means "not seen by this check before" (seen_items).

function listOf<T extends z.ZodType>(item: T) {
  return z.union([z.array(item), z.object({ Objects: z.array(item) }).transform((page) => page.Objects)]);
}

const newsSchema = z.object({
  Id: z.number(),
  Title: z.string(),
  StartDate: z.string().nullish(),
  IsHidden: z.boolean().nullish(),
});

// Comments is only tested for text, never kept.
const gradeSchema = z.object({
  GradeObjectIdentifier: z.union([z.string(), z.number()]),
  PointsNumerator: z.number().nullish(),
  DisplayedGrade: z.string().nullish(),
  Comments: z.unknown().nullish(),
});

const newsPath = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}/news/`;
const gradesPath = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}/grades/values/myGradeValues/`;

const signInNotificationKey = 'signin:active';

// A course without this tool (or one a student cannot read) has nothing new, it is not a failure.
async function getOrEmpty<T>(path: string, schema: z.ZodType<T[]>): Promise<T[]> {
  try {
    return await brightspaceGet(path, schema);
  } catch (error) {
    if (error instanceof HttpError && (error.status === 403 || error.status === 404)) return [];
    throw error;
  }
}

function hasText(comments: unknown): boolean {
  if (typeof comments === 'string') return comments.trim() !== '';
  if (comments && typeof comments === 'object' && 'Text' in comments) {
    const text = (comments as { Text?: unknown }).Text;
    return typeof text === 'string' && text.trim() !== '';
  }
  return false;
}

async function findInCourse(course: Course, now: number): Promise<FoundThing[]> {
  const [news, grades] = await Promise.all([
    getOrEmpty(newsPath(course.id), listOf(newsSchema)),
    getOrEmpty(gradesPath(course.id), listOf(gradeSchema)),
  ]);
  const found: FoundThing[] = [];
  for (const item of news) {
    const startsAt = item.StartDate ? Date.parse(item.StartDate) : 0;
    if (item.IsHidden || startsAt > now) continue;
    found.push({ key: `news:${course.id}:${item.Id}`, kind: 'announcement', courseId: course.id, title: item.Title });
  }
  for (const grade of grades) {
    const id = grade.GradeObjectIdentifier;
    if (grade.PointsNumerator != null || (grade.DisplayedGrade ?? '') !== '') {
      found.push({ key: `grade:${course.id}:${id}`, kind: 'grade', courseId: course.id, title: 'New grade posted' });
    }
    if (hasText(grade.Comments)) {
      found.push({ key: `feedback:${course.id}:${id}`, kind: 'feedback', courseId: course.id, title: 'New feedback' });
    }
  }
  return found;
}

async function pinnedCourses(): Promise<Course[]> {
  const [{ data }, prefs] = await Promise.all([getCourses(), getCoursePrefs()]);
  return applyCoursePrefs(data, prefs).courses.filter(
    (course) => course.canOpen && !course.isPast && !course.isHidden && course.isPinned,
  );
}

// Run by the background task, and once when the app opens. A signed-out session posts one "Sign-in needed" notification
// (not one every check). No connection is not a problem: the check just tries again later.
export async function runNotificationCheck(now: number = Date.now()): Promise<void> {
  try {
    const courses = await pinnedCourses();
    const found = (await Promise.all(courses.map((course) => findInCourse(course, now)))).flat();
    const seenKeys = await readSeenKeys();
    const postedInLastHour = await countLoggedSince(now - 60 * 60 * 1000);
    const settings = await readNotificationSettings();
    const { toPost, toMarkSeen } = decideNewNotifications(found, seenKeys, settings, now, postedInLastHour);

    const courseById = new Map(courses.map((course) => [course.id, course]));
    for (const thing of toPost) {
      const course = courseById.get(thing.courseId);
      await showNotificationNow(thing.kind, thing.title, course?.code ?? '', { courseId: thing.courseId });
      await insertLoggedNotification(thing.kind, thing.title, thing.courseId, now);
    }
    // A course's first look is recorded after its things, so the baseline and the things it covers go in together.
    await markSeen([...toMarkSeen, ...courses.map((course) => baselineKey(course.id))], now);
    await forgetSeen(signInNotificationKey);
  } catch (error) {
    if (error instanceof SignedOutError) {
      const seenKeys = await readSeenKeys();
      if (!seenKeys.has(signInNotificationKey)) {
        await showNotificationNow('signin', 'Sign in to Brightspace', 'NoPulse can no longer check for new things.');
        await markSeen([signInNotificationKey], now);
      }
      return;
    }
    if (error instanceof OfflineError) return;
    throw error;
  }
}
