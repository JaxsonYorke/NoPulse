import { DueItem } from '../types/dueItem';
import { formatHalifaxShortDate, formatHalifaxTime, halifaxParts } from '../utils/halifaxTime';

// Assignments and quizzes can be Google Tasks instead of calendar events (decision 0036): a task is a thing to tick off, which
// is what handing work in is. Google keeps only the date of a task's due time, so the time is written into the title.
export const taskItemTypes: readonly DueItem['type'][] = ['assignment', 'quiz'];

// `deadline` is the day it is due and `scheduled` the day it was released to the student (Brightspace's availability start,
// empty when not given), both written YYYY-MM-DD. They go in Google's Deadline and date/time fields. Google keeps only a day for
// each, so the exact times are in the title and notes.
export type TaskBody = {
  itemId: string;
  title: string;
  notes: string;
  deadline: string;
  scheduled: string;
  isDone: boolean;
};
export type ExistingTask = {
  id: string;
  itemId: string;
  title: string;
  notes: string;
  deadline: string;
  isDone: boolean;
  scheduled: string;
};
export type TaskSyncPlan = { toAdd: TaskBody[]; toChange: { id: string; body: TaskBody }[]; toRemoveIds: string[] };

// Google chooses task ids, so each task's notes end with this line and a later sync finds the task again by it.
export const taskMarker = 'NoPulse item: ';
export function itemIdFromNotes(notes: string): string | null {
  const line = notes.split('\n').find((candidate) => candidate.startsWith(taskMarker));
  return line ? line.slice(taskMarker.length) : null;
}

const typeLabels: Record<string, string> = { assignment: 'Assignment', quiz: 'Quiz' };

function deadlineFor(timestamp: number): string {
  const { year, month, day } = halifaxParts(timestamp);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function taskBodyFor(item: DueItem): TaskBody {
  return {
    itemId: item.id,
    title: `${item.course.code} · ${item.title} (${item.dueTime})`,
    notes: [
      `${typeLabels[item.type] ?? item.type} · ${item.course.name}`,
      item.startsAt ? `Opens ${formatHalifaxShortDate(item.startsAt)}, ${formatHalifaxTime(item.startsAt)}` : '',
      item.submittedDate ? `Submitted ${item.submittedDate}` : '',
      'From NoPulse, made from Brightspace. Changes made here are overwritten on the next sync.',
      `${taskMarker}${item.id}`,
    ]
      .filter(Boolean)
      .join('\n'),
    deadline: deadlineFor(item.dueAt),
    scheduled: item.startsAt ? deadlineFor(item.startsAt) : '',
    isDone: item.submittedDate !== '',
  };
}

// What to add, change and remove in the Brightspace task list. `windowStartMs` is the oldest due date the sync looks after:
// older tasks are left alone. A task the person ticked in Google stays ticked; only a submission ticks one for them.
export function planTaskSync(
  items: DueItem[],
  existing: ExistingTask[],
  includePast: boolean,
  windowStartMs: number,
): TaskSyncPlan {
  const wanted = items
    .filter((item) => taskItemTypes.includes(item.type) && (includePast || item.dayOffset >= 0))
    .map(taskBodyFor)
    .filter((body, index, all) => all.findIndex((other) => other.itemId === body.itemId) === index);
  // Two tasks for one item (made by overlapping syncs in an earlier version) are tidied: the first is kept, the rest removed.
  const existingByItem = new Map<string, ExistingTask>();
  const duplicateIds: string[] = [];
  for (const task of existing) {
    if (existingByItem.has(task.itemId)) duplicateIds.push(task.id);
    else existingByItem.set(task.itemId, task);
  }
  const toAdd: TaskBody[] = [];
  const toChange: { id: string; body: TaskBody }[] = [];
  for (const body of wanted) {
    const found = existingByItem.get(body.itemId);
    if (!found) toAdd.push(body);
    else if (
      found.title !== body.title ||
      found.notes !== body.notes ||
      found.deadline !== body.deadline ||
      found.scheduled !== body.scheduled ||
      (body.isDone && !found.isDone)
    ) {
      toChange.push({ id: found.id, body });
    }
  }
  const wantedIds = new Set(wanted.map((body) => body.itemId));
  const toRemoveIds = [...existingByItem.values()]
    .filter(
      (task) => !wantedIds.has(task.itemId) && (task.deadline === '' || Date.parse(task.deadline) >= windowStartMs),
    )
    .map((task) => task.id)
    .concat(duplicateIds);
  return { toAdd, toChange, toRemoveIds };
}
