import { ContentModule, ContentTopic } from '../types/courseContent';

// The shape the repository reads from Brightspace's table of contents, before the app's own rules are applied.
export type TocTopicSource = {
  id: number;
  title: string;
  isUnread?: boolean;
  isBookmarked?: boolean;
  isLocked?: boolean;
  isHidden?: boolean;
  endsAt?: number;
  url?: string;
  modifiedAt?: number;
};

export type TocModuleSource = {
  id: number;
  title: string;
  isHidden?: boolean;
  topics: TocTopicSource[];
  modules: TocModuleSource[];
};

// Hidden modules and topics are left out (the student is not meant to see them). A module's unread count includes the modules
// inside it, so a closed module can still show a dot for what is new.
export function buildContentTree(sources: TocModuleSource[]): ContentModule[] {
  const modules: ContentModule[] = [];
  for (const source of sources) {
    if (source.isHidden) continue;
    const topics: ContentTopic[] = source.topics
      .filter((topic) => !topic.isHidden)
      .map((topic) => ({
        id: String(topic.id),
        title: topic.title,
        isUnread: topic.isUnread === true,
        isBookmarked: topic.isBookmarked === true,
        isLocked: topic.isLocked === true,
        endsAt: topic.endsAt,
        url: topic.url,
        modifiedAt: topic.modifiedAt,
      }));
    const inner = buildContentTree(source.modules);
    const unreadCount =
      topics.filter((topic) => topic.isUnread).length + inner.reduce((sum, module) => sum + module.unreadCount, 0);
    modules.push({ id: String(source.id), title: source.title, topics, modules: inner, unreadCount });
  }
  return modules;
}
