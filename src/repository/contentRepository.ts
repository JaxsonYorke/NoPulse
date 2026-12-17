import { z } from 'zod';

import { learningEnvironmentApiVersion } from '../api/brightspaceConfig';
import { Cached } from '../api/cachedGet';
import { Course } from '../types/course';
import { TocModuleSource, TocTopicSource } from '../utils/buildContentTree';
import { getOrEmpty, parseTime } from './dueRepository';

// One course's table of contents: modules, with topics and modules inside them. Only the fields the app uses.
// Field names are from docs/guides/brightspace-api-findings.md (T9: Unread, Bookmarked, IsLocked, IsHidden, EndDateTime).
// UNVERIFIED: the nesting names (Modules, Topics, ModuleId, TopicId) are from Brightspace's documented API.
const topicSchema = z.object({
  TopicId: z.number(),
  Title: z.string(),
  Unread: z.boolean().nullish(),
  Bookmarked: z.boolean().nullish(),
  IsLocked: z.boolean().nullish(),
  IsHidden: z.boolean().nullish(),
  EndDateTime: z.string().nullish(),
  Url: z.string().nullish(),
  LastModifiedDate: z.string().nullish(),
});

type TocModule = {
  ModuleId: number;
  Title: string;
  IsHidden?: boolean | null;
  Modules?: TocModule[] | null;
  Topics?: z.infer<typeof topicSchema>[] | null;
};

const moduleSchema: z.ZodType<TocModule> = z.lazy(() =>
  z.object({
    ModuleId: z.number(),
    Title: z.string(),
    IsHidden: z.boolean().nullish(),
    Modules: z.array(moduleSchema).nullish(),
    Topics: z.array(topicSchema).nullish(),
  }),
);

const tocSchema = z.object({ Modules: z.array(moduleSchema).nullish(), Topics: z.array(topicSchema).nullish() });

function toTopic(topic: z.infer<typeof topicSchema>): TocTopicSource {
  return {
    id: topic.TopicId,
    title: topic.Title,
    isUnread: topic.Unread ?? false,
    isBookmarked: topic.Bookmarked ?? false,
    isLocked: topic.IsLocked ?? false,
    isHidden: topic.IsHidden ?? false,
    endsAt: parseTime(topic.EndDateTime),
    url: topic.Url ?? undefined,
    modifiedAt: parseTime(topic.LastModifiedDate),
  };
}

function toModule(module: TocModule): TocModuleSource {
  return {
    id: module.ModuleId,
    title: module.Title,
    isHidden: module.IsHidden ?? false,
    topics: (module.Topics ?? []).map(toTopic),
    modules: (module.Modules ?? []).map(toModule),
  };
}

export async function getCourseContent(course: Course): Promise<Cached<TocModuleSource[]>> {
  const path = `le/${learningEnvironmentApiVersion}/${course.id}/content/toc`;
  const result = await getOrEmpty(path, tocSchema, {}, 'content');
  const modules = (result.data.Modules ?? []).map(toModule);
  // Topics that sit outside any module are shown together under a module of their own.
  const looseTopics = (result.data.Topics ?? []).map(toTopic);
  if (looseTopics.length > 0) {
    modules.push({ id: -1, title: 'Other topics', topics: looseTopics, modules: [] });
  }
  return { ...result, data: modules };
}
