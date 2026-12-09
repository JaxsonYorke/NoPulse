import { z } from "zod";

import { learningPlatformApiVersion } from "../api/brightspaceConfig";
import { Cached, cachedGet } from "../api/cachedGet";
import { Course } from "../types/course";
import { parseCourseName } from "../utils/parseCourseName";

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
// Only the name, code and term come from Brightspace so far. The rest stays empty until the slices that fetch it
// (due counts) and the local database (pins, colours).
export async function getCourses(): Promise<Cached<Course[]>> {
  const path = `lp/${learningPlatformApiVersion}/enrollments/myenrollments/?orgUnitTypeId=3&isActive=true&canAccess=true`;
  const result = await cachedGet(path, enrollmentsSchema);

  const courses: Course[] = result.data.Items.filter(
    (item) =>
      item.OrgUnit.Type.Code === "Course Offering" &&
      item.Access.IsActive &&
      item.Access.CanAccess &&
      (item.Access.ClasslistRoleName == null ||
        item.Access.ClasslistRoleName.toLowerCase() === "student"),
  ).map((item) => {
    // Brightspace's own Code field is a registration number, so the code, title and term come from the name instead.
    // A name that does not follow Dal's pattern is shown as it is, with no code and no term.
    const parsed = parseCourseName(item.OrgUnit.Name);
    return {
      id: String(item.OrgUnit.Id),
      name: parsed ? parsed.title : item.OrgUnit.Name,
      prefix: parsed ? parsed.prefix : "",
      code: parsed ? parsed.code : "",
      hue: (item.OrgUnit.Id * 47) % 360,
      term: parsed ? parsed.term : "",
      isPinned: false,
      dueCount: 0,
      unreadCount: 0,
      nextDue: "",
      isPast: false,
    };
  });

  return { ...result, data: courses };
}
