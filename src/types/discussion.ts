export type DiscussionForum = { id: string; name: string; isLocked: boolean };

// mustPost: the student has to post in this topic (Brightspace's MustPostToParticipate).
export type DiscussionTopic = { id: string; forumId: string; name: string; isLocked: boolean; mustPost: boolean };

// One post. A thread starts with a post that has no parent; replies point to the post they answer.
export type DiscussionPost = {
  id: string;
  parentId?: string;
  author: string;
  text: string;
  postedAt?: number;
  isRead: boolean;
  // How deep in the thread the post is (0 for the first post). Set when the posts are put in reading order.
  depth: number;
};

// What a topic's row shows, worked out from its posts: threads (posts with no parent), all posts, the unread ones and the
// time of the newest post.
export type DiscussionTopicStats = { threads: number; posts: number; unread: number; lastPostAt?: number };
