import { CourseSummary } from './course';

export type DayGroup = 'Today' | 'Yesterday' | 'This week' | 'Earlier';

export type Announcement = {
  id: string;
  title: string;
  preview: string;
  // The whole text, for the announcement's own screen.
  body: string;
  course: CourseSummary;
  group: DayGroup;
  timeLabel: string;
  isPinnedByInstructor: boolean;
  isUnread: boolean;
};
