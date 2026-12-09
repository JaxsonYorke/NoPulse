import { z } from 'zod';

import { Cached, cachedGet } from './cachedGet';
import { learningPlatformApiVersion } from './brightspaceConfig';

// A course as Brightspace describes it. Turned into the screens' own `Course` shape in useCoursesData.
export type EnrolledCourse = { id: number; name: string; code: string };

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

// The owner's current courses. The app is for students only (decision 0017), so enrolments with another role are left out.
// UNVERIFIED: the exact role name Dal uses for students. A missing role is kept.
export async function getCourses(): Promise<Cached<EnrolledCourse[]>> {
  const path = `lp/${learningPlatformApiVersion}/enrollments/myenrollments/?orgUnitTypeId=3&isActive=true&canAccess=true`;
  const result = await cachedGet(path, enrollmentsSchema);

  const courses = result.data.Items.filter(
    (item) =>
      item.OrgUnit.Type.Code === 'Course Offering' &&
      item.Access.IsActive &&
      item.Access.CanAccess &&
      (item.Access.ClasslistRoleName == null || item.Access.ClasslistRoleName.toLowerCase() === 'student'),
  ).map((item) => ({ id: item.OrgUnit.Id, name: item.OrgUnit.Name, code: item.OrgUnit.Code ?? '' }));

  return { ...result, data: courses };
}
