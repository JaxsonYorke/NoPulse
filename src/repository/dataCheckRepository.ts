import { z } from 'zod';

import { learningEnvironmentApiVersion } from '../api/brightspaceConfig';
import { brightspaceGet } from '../api/brightspaceGet';
import { HttpError } from '../api/brightspaceErrors';
import { Course } from '../types/course';
import { listOf } from './dueRepository';

// DEBUG ONLY (About, debug mode): reads, never writes, what Brightspace gives for each course's dates, so the things the app
// guesses about (blank due dates, quiz and discussion dates, completion and bookmarks) can be checked on real data. Only counts
// and the names of items with a gap are shown, on the phone. Nothing is saved or sent.
const base = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}`;

const folderSchema = z.object({
  Name: z.string(),
  DueDate: z.string().nullish(),
  IsHidden: z.boolean().nullish(),
  Availability: z.object({ StartDate: z.string().nullish(), EndDate: z.string().nullish() }).nullish().catch(undefined),
});
const quizSchema = z.object({
  Name: z.string(),
  DueDate: z.string().nullish(),
  StartDate: z.string().nullish(),
  EndDate: z.string().nullish(),
});
const forumSchema = z.object({ ForumId: z.number(), IsHidden: z.boolean().nullish() });
const topicSchema = z.object({
  Name: z.string(),
  DueDate: z.string().nullish(),
  StartDate: z.string().nullish(),
  EndDate: z.string().nullish(),
  IsHidden: z.boolean().nullish(),
});
const tocTopicSchema = z.object({
  Bookmarked: z.boolean().nullish(),
  CompletionType: z.number().nullish(),
  StartDateTime: z.string().nullish(),
  EndDateTime: z.string().nullish(),
});
type TocModule = { Modules?: TocModule[] | null; Topics?: z.infer<typeof tocTopicSchema>[] | null };
const tocModuleSchema: z.ZodType<TocModule> = z.lazy(() =>
  z.object({ Modules: z.array(tocModuleSchema).nullish(), Topics: z.array(tocTopicSchema).nullish() }),
);
const tocSchema = z.object({ Modules: z.array(tocModuleSchema).nullish(), Topics: z.array(tocTopicSchema).nullish() });

export type CourseDataCheck = {
  courseCode: string;
  lines: string[];
};

// A tool that is missing or closed to students answers 403 or 404. That is a finding, not a failure.
async function readOrNull<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    return await brightspaceGet(path, schema);
  } catch (error) {
    if (error instanceof HttpError && (error.status === 403 || error.status === 404)) return null;
    throw error;
  }
}

function tocTopics(module: TocModule): z.infer<typeof tocTopicSchema>[] {
  return [...(module.Topics ?? []), ...(module.Modules ?? []).flatMap(tocTopics)];
}

function names(items: { Name: string }[]): string {
  return items.length === 0 ? '' : ` (${items.map((item) => item.Name).join('; ')})`;
}

export async function checkCourseData(course: Course): Promise<CourseDataCheck> {
  const lines: string[] = [];
  const folders = await readOrNull(`${base(course.id)}/dropbox/folders/`, listOf(folderSchema));
  if (!folders) {
    lines.push('Assignments: not available');
  } else {
    const visible = folders.filter((folder) => !folder.IsHidden);
    const blank = visible.filter((folder) => !folder.DueDate);
    const blankWithEnd = blank.filter((folder) => folder.Availability?.EndDate);
    lines.push(
      `Assignments: ${visible.length}, blank due date ${blank.length}${names(blank)}; of those with an end date ${blankWithEnd.length}`,
    );
    const different = visible.filter(
      (folder) =>
        folder.DueDate &&
        folder.Availability?.EndDate &&
        Date.parse(folder.DueDate) !== Date.parse(folder.Availability.EndDate),
    );
    lines.push(`Assignments whose end date differs from the due date: ${different.length}${names(different)}`);
  }

  const quizzes = await readOrNull(`${base(course.id)}/quizzes/`, listOf(quizSchema));
  if (!quizzes) {
    lines.push('Quizzes: not available');
  } else {
    const blank = quizzes.filter((quiz) => !quiz.DueDate);
    lines.push(
      `Quizzes: ${quizzes.length}, with start date ${quizzes.filter((quiz) => quiz.StartDate).length}, with due date ${quizzes.length - blank.length}, blank due date ${blank.length}${names(blank)}; of those with an end date ${blank.filter((quiz) => quiz.EndDate).length}`,
    );
  }

  const forums = await readOrNull(`${base(course.id)}/discussions/forums/`, listOf(forumSchema));
  if (!forums) {
    lines.push('Discussions: not available');
  } else {
    const topics = (
      await Promise.all(
        forums
          .filter((forum) => !forum.IsHidden)
          .map((forum) =>
            readOrNull(`${base(course.id)}/discussions/forums/${forum.ForumId}/topics/`, listOf(topicSchema)),
          ),
      )
    )
      .flat()
      .filter((topic): topic is z.infer<typeof topicSchema> => topic !== null && !topic.IsHidden);
    lines.push(
      `Discussions: ${forums.length} forums, ${topics.length} topics, with due date ${topics.filter((topic) => topic.DueDate).length}, with start date ${topics.filter((topic) => topic.StartDate).length}, with end date ${topics.filter((topic) => topic.EndDate).length}`,
    );
  }

  const toc = await readOrNull(`${base(course.id)}/content/toc`, tocSchema);
  if (!toc) {
    lines.push('Content: not available');
  } else {
    const topics = [...(toc.Topics ?? []), ...(toc.Modules ?? []).flatMap(tocTopics)];
    const completionTypes = new Map<string, number>();
    for (const topic of topics) {
      const key = String(topic.CompletionType ?? 'none');
      completionTypes.set(key, (completionTypes.get(key) ?? 0) + 1);
    }
    lines.push(
      `Content: ${topics.length} topics, bookmarked ${topics.filter((topic) => topic.Bookmarked).length}, with start date ${topics.filter((topic) => topic.StartDateTime).length}; CompletionType counts ${[...completionTypes].map(([key, count]) => `${key}:${count}`).join(' ')}`,
    );
  }
  return { courseCode: course.code, lines };
}
