import { CourseSummary } from './course';

export type DayGroup = 'Today' | 'Yesterday' | 'This week' | 'Earlier';

export type Announcement = {
  id: string;
  title: string;
  preview: string;
  course: CourseSummary;
  group: DayGroup;
  timeLabel: string;
  isPinnedByInstructor: boolean;
  isUnread: boolean;
};
