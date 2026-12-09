import { z } from 'zod';

import { learningPlatformApiVersion } from '../api/brightspaceConfig';
import { Cached, cachedGet } from '../api/cachedGet';
import { Course } from '../types/course';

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

// The owner's current courses, in the shape the screens use. The app is for students only (decision 0017), so enrolments
// with another role are left out. UNVERIFIED: the exact role name Dal uses for students. A missing role is kept.
// Only the name and code come from Brightspace so far. The rest stays empty until the slices that fetch it
// (term, due counts) and the local database (pins, colours).
export async function getCourses(): Promise<Cached<Course[]>> {
  const path = `lp/${learningPlatformApiVersion}/enrollments/myenrollments/?orgUnitTypeId=3&isActive=true&canAccess=true`;
  const result = await cachedGet(path, enrollmentsSchema);

  const courses: Course[] = result.data.Items.filter(
    (item) =>
      item.OrgUnit.Type.Code === 'Course Offering' &&
      item.Access.IsActive &&
      item.Access.CanAccess &&
      (item.Access.ClasslistRoleName == null || item.Access.ClasslistRoleName.toLowerCase() === 'student'),
  ).map((item) => ({
    id: String(item.OrgUnit.Id),
    name: item.OrgUnit.Name,
    // Dal's real code format has not been seen yet, so the code is shown as Brightspace gives it.
    prefix: item.OrgUnit.Code ?? '',
    code: item.OrgUnit.Code ?? '',
    hue: (item.OrgUnit.Id * 47) % 360,
    term: '',
    isPinned: false,
    dueCount: 0,
    unreadCount: 0,
    nextDue: '',
    isPast: false,
  }));

  return { ...result, data: courses };
}
