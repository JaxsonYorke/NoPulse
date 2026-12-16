import { readSetting, writeSetting } from '../db/settings';
import { DueItem } from '../types/dueItem';
import { pastWindowDays } from '../utils/buildDueItems';
import { addEvent, changeEvent, createBrightspaceCalendar, listAppEvents, removeEvent } from './googleCalendarApi';
import { addTask, changeTask, createBrightspaceTaskList, listAppTasks, removeTask } from './googleTasksApi';
import { GoogleApiError } from './googleRequest';
import { CalendarSyncOptions, planCalendarSync } from './planCalendarSync';
import { planTaskSync } from './planTaskSync';

export const calendarIdSetting = 'googleCalendarId';
export const calendarSyncOnSetting = 'googleCalendarSyncOn';
export const calendarLastSyncSetting = 'googleCalendarLastSync';
export const calendarIncludePastSetting = 'googleCalendarIncludePast';
export const calendarTasksOnSetting = 'googleCalendarTasksOn';
export const taskListIdSetting = 'googleTaskListId';

export type CalendarSyncResult = { added: number; changed: number; removed: number };

async function listOrCreate(fromMs: number) {
  const savedId = await readSetting(calendarIdSetting);
  if (savedId) {
    try {
      return { calendarId: savedId, existing: await listAppEvents(savedId, fromMs) };
    } catch (error) {
      // The calendar was deleted in Google: make a new one below.
      if (!(error instanceof GoogleApiError && (error.status === 404 || error.status === 410))) throw error;
    }
  }
  const calendarId = await createBrightspaceCalendar();
  await writeSetting(calendarIdSetting, calendarId);
  return { calendarId, existing: [] };
}

const oneDay = 24 * 60 * 60 * 1000;
// Google lets one person make 30 task changes a minute, so a big first sync waits between them.
const taskWriteGapMs = 2100;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// The Brightspace task list, made when the tasks option is first on. With the option off the list is only looked at if it
// exists, so its tasks can be taken out again.
async function taskListWithTasks(tasksOn: boolean) {
  const savedId = await readSetting(taskListIdSetting);
  if (savedId) {
    try {
      return { listId: savedId, existing: await listAppTasks(savedId) };
    } catch (error) {
      if (!(error instanceof GoogleApiError && (error.status === 404 || error.status === 410))) throw error;
    }
  }
  if (!tasksOn) return null;
  const listId = await createBrightspaceTaskList();
  await writeSetting(taskListIdSetting, listId);
  return { listId, existing: [] };
}

// Puts what Today lists into the person's "Brightspace" Google calendar, and with the tasks option its assignments and
// quizzes into the "Brightspace" task list instead (decision 0036). Requests go one at a time.
// One sync at a time. A sync with many task writes takes minutes (30 writes a minute), and a second one starting meanwhile would
// list the tasks before the first had finished and add them again. Each sync waits for the one before it, then reads Google's
// list fresh, so it sees what the earlier one did.
let lastSync: Promise<unknown> = Promise.resolve();
export function syncBrightspaceCalendar(
  items: DueItem[],
  options: CalendarSyncOptions,
  now = Date.now(),
): Promise<CalendarSyncResult> {
  const thisSync = lastSync.then(() => runSync(items, options, now));
  lastSync = thisSync.catch(() => undefined);
  return thisSync;
}

async function runSync(items: DueItem[], options: CalendarSyncOptions, now: number): Promise<CalendarSyncResult> {
  // Google lists events that end after this moment. It reaches back as far as Today's Past group does, so past events are
  // kept in step too (and removed when includePast is turned off); anything older than that is left alone.
  const windowStartMs = now - (pastWindowDays + 1) * oneDay;
  const { calendarId, existing } = await listOrCreate(windowStartMs);
  const plan = planCalendarSync(items, existing, options);
  for (const body of plan.toAdd) await addEvent(calendarId, body);
  for (const body of plan.toChange) await changeEvent(calendarId, body);
  for (const id of plan.toRemoveIds) await removeEvent(calendarId, id);

  let { added, changed, removed } = {
    added: plan.toAdd.length,
    changed: plan.toChange.length,
    removed: plan.toRemoveIds.length,
  };
  const taskList = await taskListWithTasks(options.tasksOn);
  if (taskList) {
    const taskPlan = planTaskSync(
      options.tasksOn ? items : [],
      taskList.existing,
      options.includePast,
      // With tasks off every task the app made is removed, however old; with them on, tasks older than the window are left alone.
      options.tasksOn ? windowStartMs : 0,
    );
    const writes: (() => Promise<void>)[] = [
      ...taskPlan.toAdd.map((body) => () => addTask(taskList.listId, body)),
      ...taskPlan.toChange.map(
        ({ id, body }) =>
          () =>
            changeTask(taskList.listId, id, body),
      ),
      ...taskPlan.toRemoveIds.map((id) => () => removeTask(taskList.listId, id)),
    ];
    for (const [index, write] of writes.entries()) {
      if (index > 0) await wait(taskWriteGapMs);
      await write();
    }
    added += taskPlan.toAdd.length;
    changed += taskPlan.toChange.length;
    removed += taskPlan.toRemoveIds.length;
  }
  await writeSetting(calendarLastSyncSetting, String(now));
  return { added, changed, removed };
}
