import { readSetting, writeSetting } from '../db/settings';
import { DueItem } from '../types/dueItem';
import {
  CalendarApiError,
  addEvent,
  changeEvent,
  createBrightspaceCalendar,
  listAppEvents,
  removeEvent,
} from './googleCalendarApi';
import { planCalendarSync } from './planCalendarSync';

export const calendarIdSetting = 'googleCalendarId';
export const calendarSyncOnSetting = 'googleCalendarSyncOn';
export const calendarLastSyncSetting = 'googleCalendarLastSync';

export type CalendarSyncResult = { added: number; changed: number; removed: number };

async function listOrCreate(fromMs: number) {
  const savedId = await readSetting(calendarIdSetting);
  if (savedId) {
    try {
      return { calendarId: savedId, existing: await listAppEvents(savedId, fromMs) };
    } catch (error) {
      // The calendar was deleted in Google: make a new one below.
      if (!(error instanceof CalendarApiError && (error.status === 404 || error.status === 410))) throw error;
    }
  }
  const calendarId = await createBrightspaceCalendar();
  await writeSetting(calendarIdSetting, calendarId);
  return { calendarId, existing: [] };
}

// Puts what Today lists into the person's "Brightspace" Google calendar (decision 0036). Requests go one at a time.
export async function syncBrightspaceCalendar(items: DueItem[], now = Date.now()): Promise<CalendarSyncResult> {
  // Google lists events that end after this moment, so what already finished today is left alone.
  const { calendarId, existing } = await listOrCreate(now);
  const plan = planCalendarSync(items, existing);
  for (const body of plan.toAdd) await addEvent(calendarId, body);
  for (const body of plan.toChange) await changeEvent(calendarId, body);
  for (const id of plan.toRemoveIds) await removeEvent(calendarId, id);
  await writeSetting(calendarLastSyncSetting, String(now));
  return { added: plan.toAdd.length, changed: plan.toChange.length, removed: plan.toRemoveIds.length };
}
