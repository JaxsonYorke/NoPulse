import { Reminder } from '../db/reminders';
import { CourseSummary } from '../types/course';
import { DueItem, DueItemGroup, DueItemType } from '../types/dueItem';
import { formatHalifaxShortDate, formatHalifaxTime, halifaxDayOffset, halifaxWeekday } from './halifaxTime';

// One thing that is due, as read from Brightspace, before it is grouped and worded for the screen.
export type DueSource = {
  // Stable across refreshes, for example "assignment:12345:678". Done ticks and notes are saved under it.
  id: string;
  title: string;
  type: DueItemType;
  courseId: string;
  dueAt: number;
  // When the student submitted it, in milliseconds. Undefined when not submitted or not known.
  submittedAt?: number;
  // A grade is posted for it, which also means it was handed in even when the submission itself cannot be read.
  isGraded?: boolean;
  // When it was released to the student (Brightspace's availability start), in milliseconds. Undefined when not given.
  startsAt?: number;
};

// How far back an unfinished item still shows as overdue, and how far ahead the list looks. Both are guesses to be
// tuned on real data (design open question: look-ahead).
export const overdueWindowDays = 14;
export const lookAheadDays = 90;
// How far back "Past" work reaches when the person turns on the Past switch.
export const pastWindowDays = 90;
const soonHours = 24;

const millisecondsPerHour = 3600000;

function groupFor(dayOffset: number, isOverdue: boolean): DueItemGroup {
  if (isOverdue) return 'Overdue';
  if (dayOffset <= 0) return 'Today';
  if (dayOffset === 1) return 'Tomorrow';
  if (dayOffset <= 6) return 'This week';
  return 'Later';
}

// Worded as the design shows: a time for today and tomorrow, weekday and time further out, and how long ago when late.
function dueLabelFor(source: DueSource, dayOffset: number, isOverdue: boolean, now: number): string {
  const time = formatHalifaxTime(source.dueAt);
  if (isOverdue) {
    const hoursAgo = Math.floor((now - source.dueAt) / millisecondsPerHour);
    if (dayOffset === 0) return hoursAgo < 1 ? 'Just now' : `${hoursAgo} h ago`;
    return dayOffset === -1 ? '1 day ago' : `${-dayOffset} days ago`;
  }
  if (dayOffset <= 1) return time;
  return `${halifaxWeekday(source.dueAt)} ${time}`;
}

// Turns what was read from Brightspace into the rows Today shows: unfinished late work, then everything coming up, soonest
// first. Items whose course is not in `courses` (a hidden or past course) are left out. A late item that was submitted is
// not overdue, so it is dropped, but a submitted item that is still to come stays, with its Submitted badge.
// With `past`, finished work from the last 90 days is added as a "Past" group at the end (newest first): late items that
// were handed in, and items older than the Overdue window that the person ticked done (`past.doneIds`). Unfinished old
// work and events stay out.
export type PastOptions = { doneIds: Set<string> };

export function buildDueItems(
  sources: DueSource[],
  courses: CourseSummary[],
  now: number,
  past?: PastOptions,
): DueItem[] {
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const items: DueItem[] = [];
  const pastItems: DueItem[] = [];
  const seen = new Set<string>();

  for (const source of sources) {
    const course = courseById.get(source.courseId);
    if (!course || seen.has(source.id)) {
      continue;
    }
    seen.add(source.id);
    const dayOffset = halifaxDayOffset(source.dueAt, now);
    const isSubmitted = source.submittedAt !== undefined;
    const isHandedIn = isSubmitted || source.isGraded === true;
    const isLate = source.dueAt < now;
    // An event that has started is simply over: there is nothing to hand in, so it is never overdue.
    if (isLate && (isHandedIn || source.type === 'event' || dayOffset < -overdueWindowDays)) {
      if (
        past &&
        source.type !== 'event' &&
        dayOffset >= -pastWindowDays &&
        (isHandedIn || past.doneIds.has(source.id))
      ) {
        pastItems.push({
          id: source.id,
          title: source.title,
          type: source.type,
          course,
          group: 'Past',
          dueAt: source.dueAt,
          startsAt: source.startsAt,
          dayOffset,
          dueLabel: formatHalifaxShortDate(source.dueAt),
          dueTime: formatHalifaxTime(source.dueAt),
          isOverdue: false,
          isSoon: false,
          submittedDate: isSubmitted ? formatHalifaxShortDate(source.submittedAt as number) : '',
        });
      }
      continue;
    }
    if (dayOffset > lookAheadDays) {
      continue;
    }
    const isOverdue = isLate && !isHandedIn;
    items.push({
      id: source.id,
      title: source.title,
      type: source.type,
      course,
      group: groupFor(dayOffset, isOverdue),
      dueAt: source.dueAt,
      startsAt: source.startsAt,
      dayOffset,
      dueLabel: dueLabelFor(source, dayOffset, isOverdue, now),
      dueTime: formatHalifaxTime(source.dueAt),
      isOverdue,
      isSoon: !isOverdue && source.dueAt - now <= soonHours * millisecondsPerHour,
      submittedDate: isSubmitted ? formatHalifaxShortDate(source.submittedAt as number) : '',
    });
  }

  return [...items.sort((a, b) => a.dueAt - b.dueAt), ...pastItems.sort((a, b) => b.dueAt - a.dueAt)];
}

// Not tied to any course, so a reminder from + New still has a colour and a name on the timeline and calendar.
const personalCourse: CourseSummary = { id: '', name: 'Personal', prefix: '', code: 'Personal', hue: 45 };

// The student's reminders as rows for the Timeline and Calendar, which show them beside what is due. A missed one counts as
// overdue, so it sits under Overdue like the design says.
export function buildReminderItems(reminders: Reminder[], courses: CourseSummary[], now: number): DueItem[] {
  return reminders.map((reminder) => {
    const dayOffset = halifaxDayOffset(reminder.remindAt, now);
    const isMissed = reminder.remindAt <= now;
    const hoursAgo = Math.floor((now - reminder.remindAt) / millisecondsPerHour);
    return {
      id: `reminder:${reminder.id}`,
      title: reminder.title,
      type: 'reminder' as const,
      course: courses.find((course) => course.id === reminder.courseId) ?? personalCourse,
      group: groupFor(dayOffset, isMissed),
      dueAt: reminder.remindAt,
      dayOffset,
      dueLabel: isMissed
        ? dayOffset === 0
          ? `${hoursAgo} h ago`
          : `${-dayOffset} days ago`
        : formatHalifaxTime(reminder.remindAt),
      dueTime: formatHalifaxTime(reminder.remindAt),
      isOverdue: isMissed,
      isSoon: false,
      submittedDate: '',
    };
  });
}
