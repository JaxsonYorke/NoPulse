import { CourseSummary } from './course';

export type DueItemType = 'assignment' | 'quiz' | 'discussion' | 'checklist' | 'event' | 'reminder';

export type DueItemGroup = 'Overdue' | 'Today' | 'Tomorrow' | 'This week' | 'Later' | 'Past';

export type DueItem = {
  id: string;
  title: string;
  type: DueItemType;
  course: CourseSummary;
  group: DueItemGroup;
  // When it is due, in milliseconds since 1970 (UTC). Brightspace's time, before any display conversion.
  dueAt: number;
  // When it was released to the student (an assignment's availability start, a quiz's start), in milliseconds. Not every item has one.
  startsAt?: number;
  // Days from today in Dal's time zone. Negative means overdue.
  dayOffset: number;
  // Short text for the right side of the row, for example "11:59 PM" or "Wed 2:30 PM" or "2 days ago".
  dueLabel: string;
  // Time only, for the timeline cards.
  dueTime: string;
  isOverdue: boolean;
  isSoon: boolean;
  // For example "Nov 21". Empty when not submitted.
  submittedDate: string;
};
