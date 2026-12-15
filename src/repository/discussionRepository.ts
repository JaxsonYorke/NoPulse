import { z } from 'zod';

import { learningEnvironmentApiVersion } from '../api/brightspaceConfig';
import { Cached } from '../api/cachedGet';
import { DiscussionForum, DiscussionPost, DiscussionTopic } from '../types/discussion';
import { htmlToText } from '../utils/htmlToText';
import { getOrEmpty, listOf, parseTime } from './dueRepository';

// Discussions of one course, read only. Findings T5: forums and topics list normally, the thread calls are 404, and
// `topics/{t}/posts/` returns every post with `IsRead` per student. A group-only topic answers 403 (treated as empty).
// Reading a post does NOT mark it read in Brightspace (that write is untested, decision 0030).
const forumSchema = z.object({
  ForumId: z.number(),
  Name: z.string(),
  IsHidden: z.boolean().nullish(),
  IsLocked: z.boolean().nullish(),
});

const topicSchema = z.object({
  TopicId: z.number(),
  Name: z.string(),
  IsHidden: z.boolean().nullish(),
  IsLocked: z.boolean().nullish(),
  MustPostToParticipate: z.boolean().nullish(),
});

const postSchema = z.object({
  PostId: z.number(),
  ParentPostId: z.number().nullish(),
  IsRead: z.boolean().nullish(),
  IsDeleted: z.boolean().nullish(),
  Message: z.union([z.string(), z.object({ Text: z.string().nullish(), Html: z.string().nullish() })]).nullish(),
  DatePosted: z.string().nullish(),
  PostingUserDisplayName: z.string().nullish(),
});

const base = (courseId: string) => `le/${learningEnvironmentApiVersion}/${courseId}/discussions/forums/`;

export async function getForums(courseId: string): Promise<Cached<DiscussionForum[]>> {
  const result = await getOrEmpty(base(courseId), listOf(forumSchema), []);
  return {
    ...result,
    data: result.data
      .filter((forum) => !forum.IsHidden)
      .map((forum) => ({ id: String(forum.ForumId), name: forum.Name, isLocked: forum.IsLocked === true })),
  };
}

export async function getForumTopics(courseId: string, forumId: string): Promise<Cached<DiscussionTopic[]>> {
  const result = await getOrEmpty(`${base(courseId)}${forumId}/topics/`, listOf(topicSchema), []);
  return {
    ...result,
    data: result.data
      .filter((topic) => !topic.IsHidden)
      .map((topic) => ({
        id: String(topic.TopicId),
        forumId,
        name: topic.Name,
        isLocked: topic.IsLocked === true,
        mustPost: topic.MustPostToParticipate === true,
      })),
  };
}

export async function getTopicPosts(
  courseId: string,
  forumId: string,
  topicId: string,
): Promise<Cached<Omit<DiscussionPost, 'depth'>[]>> {
  const result = await getOrEmpty(`${base(courseId)}${forumId}/topics/${topicId}/posts/`, listOf(postSchema), []);
  return {
    ...result,
    data: result.data
      .filter((post) => !post.IsDeleted)
      .map((post) => {
        const message = post.Message;
        const html = typeof message === 'string' ? message : (message?.Html ?? message?.Text ?? '');
        return {
          id: String(post.PostId),
          parentId: post.ParentPostId ? String(post.ParentPostId) : undefined,
          author: post.PostingUserDisplayName ?? 'Someone',
          text: htmlToText(html),
          postedAt: parseTime(post.DatePosted),
          isRead: post.IsRead !== false,
        };
      }),
  };
}
