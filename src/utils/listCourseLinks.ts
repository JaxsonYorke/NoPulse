import { ContentModule, ContentTopic } from '../types/courseContent';
import { brightspaceBaseUrl } from '../api/brightspaceConfig';

// Topics in a course's Content that lead to another website (design: Overview "Course links"), in the order of the course.
export function listCourseLinks(modules: ContentModule[]): ContentTopic[] {
  return modules.flatMap((module) => [
    ...module.topics.filter(
      (topic) =>
        !topic.isLocked && topic.url && /^https?:\/\//i.test(topic.url) && !topic.url.startsWith(brightspaceBaseUrl),
    ),
    ...listCourseLinks(module.modules),
  ]);
}
