import { useEffect, useMemo, useRef } from 'react';

import {
  calendarIncludePastSetting,
  calendarSyncOnSetting,
  calendarTasksOnSetting,
  syncBrightspaceCalendar,
} from '../calendar/syncBrightspaceCalendar';
import { useItemState } from './useItemState';
import { useSavedSetting } from './useSavedSetting';
import { useTodayData } from './useTodayData';

const onOff = ['on', 'off'] as const;

// The list that goes to the Brightspace Google calendar (decision 0036): Today's list, with its Past group (handed-in work
// from the last 90 days) when "Include past work" is on. The 90-day list is only asked for while sync is on, so someone who
// never connected Google makes no extra requests.
export function useCalendarSourceItems() {
  const { stateById } = useItemState();
  const doneIds = useMemo(
    () => new Set(Object.keys(stateById).filter((id) => stateById[id].doneAt !== undefined)),
    [stateById],
  );
  const syncOn = useSavedSetting(calendarSyncOnSetting, 'off', onOff);
  const includePast = useSavedSetting(calendarIncludePastSetting, 'on', onOff);
  const tasksOn = useSavedSetting(calendarTasksOnSetting, 'off', onOff);
  const wantsPast = syncOn.value === 'on' && includePast.value === 'on';
  const pastOptions = useMemo(() => (wantsPast ? { doneIds } : undefined), [wantsPast, doneIds]);
  const today = useTodayData(pastOptions);
  return { items: today.items, status: today.status, syncOn, includePast, tasksOn };
}

// Keeps the "Brightspace" Google calendar up to date when that list changes, if the person turned sync on. It only runs on
// a settled list (not while loading or showing a saved copy) and only when the list actually changed, so opening Today
// again without changes makes no Google requests. A failure is dropped here; Sync now on the Calendar page shows the reason.
export function useCalendarSync() {
  const { items, status, syncOn, includePast, tasksOn } = useCalendarSourceItems();
  const lastSynced = useRef('');
  useEffect(() => {
    if (status !== 'ready' || syncOn.value !== 'on') return;
    const signature = `${includePast.value}|${tasksOn.value}|${items
      .map((item) => `${item.id}@${item.dueAt}@${item.title}@${item.submittedDate}@${item.startsAt ?? ''}`)
      .join('|')}`;
    if (signature === lastSynced.current) return;
    lastSynced.current = signature;
    syncBrightspaceCalendar(items, { includePast: includePast.value === 'on', tasksOn: tasksOn.value === 'on' }).catch(
      () => {
        // Tried again the next time the list changes.
        lastSynced.current = '';
      },
    );
  }, [items, status, syncOn.value, includePast.value, tasksOn.value]);
}
