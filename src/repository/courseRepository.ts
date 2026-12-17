import { z } from 'zod';

import { learningPlatformApiVersion } from '../api/brightspaceConfig';
import { Cached, cachedGet } from '../api/cachedGet';
import { readAllCoursePrefs, writeCoursePrefs } from '../db/coursePrefs';
import { Course, CourseDetails, CoursePrefs } from '../types/course';
import { parseCourseName } from '../utils/parseCourseName';

// Only the fields the app uses. Zod drops everything else the server sends.
const enrollmentsSchema = z.object({
  Items: z.array(
    z.object({
      OrgUnit: z.object({
        Id: z.number(),
        Name: z.string(),
        Code: z.string().nullish(),
        Type: z.object({ Code: z.string() }),
      }),
      Access: z.object({
        IsActive: z.boolean(),
        CanAccess: z.boolean(),
        ClasslistRoleName: z.string().nullish(),
      }),
    }),
  ),
});

// The owner's courses, current and past, in the shape the screens use. The app is for students only (decision 0017), so enrolments
// with another role are left out. UNVERIFIED: the exact role name Dal uses for students. A missing role is kept.
// Only the name, code, term and whether the course is still open come from Brightspace so far. The rest stays empty
// until the slices that fetch it (due counts).
// The call has no isActive or canAccess filter on purpose: Dal's older courses come back with CanAccess false (test T2),
// and those are the Past tab. Their pages and grades return 403, so they are listed but cannot be opened.
export async function getCourses(): Promise<Cached<Course[]>> {
  const path = `lp/${learningPlatformApiVersion}/enrollments/myenrollments/?orgUnitTypeId=3`;
  const result = await cachedGet(path, enrollmentsSchema);

  const courses: Course[] = result.data.Items.filter(
    (item) =>
      item.OrgUnit.Type.Code === 'Course Offering' &&
      (item.Access.ClasslistRoleName == null || item.Access.ClasslistRoleName.toLowerCase() === 'student'),
  ).map((item) => {
    // Brightspace's own Code field is a registration number, so the code, title and term come from the name instead.
    // A name that does not follow Dal's pattern is shown as it is, with no code and no term.
    const parsed = parseCourseName(item.OrgUnit.Name);
    // A name outside Dal's pattern (a department's own courses) has no code in it, so Brightspace's short code (for example
    // ONLC.FCS.TS) is used, which keeps the banner from being blank. Courses that fit the pattern never use it.
    const fallbackCode = parsed ? '' : (item.OrgUnit.Code ?? '');
    const canOpen = item.Access.IsActive && item.Access.CanAccess;
    return {
      id: String(item.OrgUnit.Id),
      name: parsed ? parsed.title : item.OrgUnit.Name,
      prefix: parsed ? parsed.prefix : fallbackCode.split('.')[0].slice(0, 4),
      code: parsed ? parsed.code : fallbackCode,
      hue: (item.OrgUnit.Id * 47) % 360,
      term: parsed ? parsed.term : '',
      isPinned: false,
      isHidden: false,
      dueCount: 0,
      unreadCount: 0,
      nextDue: '',
      isPast: !canOpen,
      canOpen,
    };
  });

  return { ...result, data: courses };
}

export function getCoursePrefs(): Promise<Record<string, CoursePrefs>> {
  return readAllCoursePrefs();
}

// Pass an empty object to go back to what Brightspace says.
export function saveCoursePrefs(courseId: string, prefs: CoursePrefs): Promise<void> {
  return writeCoursePrefs(courseId, prefs);
}

// Puts the owner's own wording over Brightspace's (decision 0029). `originals` keeps Brightspace's version for the edit sheet.
export function applyCoursePrefs(
  courses: Course[],
  prefsByCourse: Record<string, CoursePrefs>,
): { courses: Course[]; originals: Record<string, CourseDetails> } {
  const originals: Record<string, CourseDetails> = {};
  const merged = courses.map((course) => {
    originals[course.id] = { title: course.name, code: course.code, term: course.term, isPast: course.isPast };
    const prefs = prefsByCourse[course.id];
    if (!prefs) {
      return course;
    }
    const code = prefs.code ?? course.code;
    return {
      ...course,
      name: prefs.nickname ?? prefs.title ?? course.name,
      code,
      // The letters are the first word of the code, for example CSCI in "CSCI 1110".
      prefix: prefs.code ? code.split(' ')[0] : course.prefix,
      term: prefs.term ?? course.term,
      isPast: prefs.isPast ?? course.isPast,
      hue: prefs.hue ?? course.hue,
      isPinned: prefs.isPinned ?? course.isPinned,
      isHidden: prefs.isHidden ?? course.isHidden,
    };
  });
  return { courses: merged, originals };
}
