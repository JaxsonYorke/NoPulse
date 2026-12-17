import { z } from 'zod';

import { learningEnvironmentApiVersion } from '../api/brightspaceConfig';
import { Cached } from '../api/cachedGet';
import { instructorNames } from '../utils/instructorNames';
import { getOrEmpty } from './dueRepository';

// The classlist holds every member of the course. The schema keeps only the instructors' names, so what is saved in the
// cache and handed to the screens never has a student's or TA's name in it.
const personSchema = z.object({ DisplayName: z.string().nullish(), ClasslistRoleDisplayName: z.string().nullish() });
// UNVERIFIED: whether the list comes back bare or wrapped in `Items`; both are accepted.
const instructorsSchema = z
  .union([z.array(personSchema), z.object({ Items: z.array(personSchema) }).transform((page) => page.Items)])
  .transform(instructorNames);

export function getInstructors(courseId: string): Promise<Cached<string[]>> {
  return getOrEmpty(`le/${learningEnvironmentApiVersion}/${courseId}/classlist/`, instructorsSchema, [], 'instructors');
}
