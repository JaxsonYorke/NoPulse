import { Announcement } from '../types/announcement';
import { Course } from '../types/course';
import { formatHalifaxShortDate, formatHalifaxTime, halifaxDayOffset } from './halifaxTime';

// One announcement as Brightspace sends it, cut down to what the Inbox uses.
export type AnnouncementSource = {
  courseId: string;
  id: number;
  title: string;
  // Plain text, may be empty.
  body: string;
  postedAt: number;
  isPinnedByInstructor: boolean;
};

// Brightspace has no read flag for announcements (test T7), so read marks are kept on the phone in item_state. An
// announcement with no mark counts as unread only while it is this recent, so the first look does not show a whole term as new.
export const unreadWindowDays = 14;

// The mark "the owner set this back to unread", kept in the same column as a read time (a real time is never below 0).
export const markedUnread = -1;

export function announcementKey(courseId: string, id: number): string {
  return `news:${courseId}:${id}`;
}

function dayGroup(dayOffset: number): Announcement['group'] {
  if (dayOffset >= 0) return 'Today';
  if (dayOffset === -1) return 'Yesterday';
  return dayOffset > -7 ? 'This week' : 'Earlier';
}

function previewOf(body: string): string {
  return body.replace(/\s+/g, ' ').trim().slice(0, 200);
}

// `readMarks` is the doneAt of the item's saved state, by announcement key.
export function buildAnnouncements(
  sources: AnnouncementSource[],
  courses: Course[],
  readMarks: Record<string, number | undefined>,
  now: number,
): Announcement[] {
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const unreadSince = now - unreadWindowDays * 24 * 60 * 60 * 1000;
  return sources
    .filter((source) => courseById.has(source.courseId) && source.postedAt <= now)
    .sort((a, b) => b.postedAt - a.postedAt)
    .map((source) => {
      const key = announcementKey(source.courseId, source.id);
      const mark = readMarks[key];
      const dayOffset = halifaxDayOffset(source.postedAt, now);
      return {
        id: key,
        title: source.title,
        preview: previewOf(source.body),
        body: source.body,
        course: courseById.get(source.courseId) as Course,
        group: dayGroup(dayOffset),
        timeLabel: dayOffset >= 0 ? formatHalifaxTime(source.postedAt) : formatHalifaxShortDate(source.postedAt),
        isPinnedByInstructor: source.isPinnedByInstructor,
        isUnread: mark === undefined ? source.postedAt >= unreadSince : mark === markedUnread,
      };
    });
}
