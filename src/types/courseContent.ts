// A course's content as a tree: modules that hold topics and more modules (the Course page's Content tab).
export type ContentTopic = {
  id: string;
  title: string;
  // Brightspace flags topics the student has not opened.
  isUnread: boolean;
  isBookmarked: boolean;
  isLocked: boolean;
  // When the topic stops being available or is due, if Brightspace gives a date.
  endsAt?: number;
  // Where the topic is, as Brightspace gives it: a path on Brightspace or a full link to another site. Missing for some.
  url?: string;
  // When the topic was last changed in Brightspace, if it says.
  modifiedAt?: number;
};

export type ContentModule = {
  id: string;
  title: string;
  topics: ContentTopic[];
  modules: ContentModule[];
  // Unread topics in this module and every module inside it.
  unreadCount: number;
};
