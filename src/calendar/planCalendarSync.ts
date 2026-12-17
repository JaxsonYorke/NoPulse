import { DueItem } from '../types/dueItem';
import { taskItemTypes } from './planTaskSync';

// What one Brightspace item looks like in the Google calendar.
export type CalendarEventBody = {
  id: string;
  summary: string;
  description: string;
  startMs: number;
  endMs: number;
};

// What the Google calendar already holds for an event the app made.
export type ExistingCalendarEvent = {
  id: string;
  summary: string;
  description: string;
  startMs: number;
  endMs: number;
};

export type CalendarSyncPlan = { toAdd: CalendarEventBody[]; toChange: CalendarEventBody[]; toRemoveIds: string[] };

const thirtyMinutes = 30 * 60 * 1000;
const typeLabels: Record<DueItem['type'], string> = {
  assignment: 'Assignment',
  quiz: 'Quiz',
  discussion: 'Discussion post',
  checklist: 'Checklist',
  event: 'Course event',
  reminder: 'Reminder',
};

// Google event ids may only use 0-9 and a-v (base32hex), so the item's id is written as hex (which fits) after a fixed
// prefix. The same item always gets the same id, which is how a later sync finds the event again without storing a list.
export const appEventIdPrefix = 'np';
export function eventIdFor(itemId: string): string {
  let hex = '';
  for (const byte of new TextEncoder().encode(itemId)) hex += byte.toString(16).padStart(2, '0');
  return appEventIdPrefix + hex;
}

export function eventBodyFor(item: DueItem): CalendarEventBody {
  return {
    id: eventIdFor(item.id),
    // A tick in front shows at a glance in Google that it was handed in.
    summary: `${item.submittedDate ? '✓ ' : ''}${item.course.code} · ${item.title}`,
    description: `${typeLabels[item.type]} · ${item.course.name}${item.submittedDate ? `\nSubmitted ${item.submittedDate}` : ''}\nFrom NoPulse, made from Brightspace. Changes made here are overwritten on the next sync.`,
    // A due time is a moment, so the event is the half hour before it: the calendar shows when to finish by.
    startMs: item.dueAt - thirtyMinutes,
    endMs: item.dueAt,
  };
}

// Compares what Today lists now with what the calendar holds. With `includePast` everything Today lists goes in, overdue
// and handed-in work included; without it only today and later does. The person's own reminders stay out of it (they are
// not Brightspace's). Events the app made earlier that no longer match an item (moved counts as a change; removed from
// Brightspace, or past work with includePast off) are removed.
export type CalendarSyncOptions = { includePast: boolean; tasksOn: boolean };

export function planCalendarSync(
  items: DueItem[],
  existing: ExistingCalendarEvent[],
  { includePast, tasksOn }: CalendarSyncOptions,
): CalendarSyncPlan {
  const wanted = items
    // With tasks on, assignments and quizzes are tasks instead, so their events are taken out of the calendar.
    .filter((item) => !(tasksOn && taskItemTypes.includes(item.type)))
    .filter((item) => item.type !== 'reminder' && (includePast || item.dayOffset >= 0))
    .map(eventBodyFor)
    // Two items cannot share an id; the first one wins.
    .filter((body, index, all) => all.findIndex((other) => other.id === body.id) === index);
  const existingById = new Map(existing.map((event) => [event.id, event]));
  const toAdd: CalendarEventBody[] = [];
  const toChange: CalendarEventBody[] = [];
  for (const body of wanted) {
    const found = existingById.get(body.id);
    if (!found) toAdd.push(body);
    else if (
      found.summary !== body.summary ||
      found.description !== body.description ||
      found.startMs !== body.startMs ||
      found.endMs !== body.endMs
    ) {
      toChange.push(body);
    }
  }
  const wantedIds = new Set(wanted.map((body) => body.id));
  const toRemoveIds = existing.filter((event) => !wantedIds.has(event.id)).map((event) => event.id);
  return { toAdd, toChange, toRemoveIds };
}
