import { DayGroup } from './announcement';
import { CourseSummary } from './course';

export type NotificationKind = 'due' | 'grade' | 'news';

export type NotificationItem = {
  id: string;
  kind: NotificationKind;
  title: string;
  course: CourseSummary;
  group: DayGroup;
  timeLabel: string;
  isUnread: boolean;
  // Only for kind "grade". Hidden until the row is opened.
  scoreText: string;
  // Only for kind "due", for example "11:59 PM".
  dueTime: string;
};
