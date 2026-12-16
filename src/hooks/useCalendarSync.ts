import { useEffect, useRef } from 'react';

import { calendarSyncOnSetting, syncBrightspaceCalendar } from '../calendar/syncBrightspaceCalendar';
import { readSetting } from '../db/settings';
import { DueItem } from '../types/dueItem';
import { ScreenStatus } from '../types/screenStatus';

// Keeps the "Brightspace" Google calendar up to date when Today's list changes, if the person turned sync on (decision 0036).
// It only runs on a settled list (not while loading or showing a saved copy) and only when the list actually changed, so
// opening Today again without changes makes no Google requests. A failure is dropped here; Sync now on the Calendar page
// shows the reason.
export function useCalendarSync(items: DueItem[], status: ScreenStatus) {
  const lastSynced = useRef('');
  useEffect(() => {
    if (status !== 'ready') return;
    const signature = items.map((item) => `${item.id}@${item.dueAt}`).join('|');
    if (signature === lastSynced.current) return;
    lastSynced.current = signature;
    void (async () => {
      try {
        if ((await readSetting(calendarSyncOnSetting)) !== 'on') return;
        await syncBrightspaceCalendar(items);
      } catch {
        // Tried again the next time the list changes.
        lastSynced.current = '';
      }
    })();
  }, [items, status]);
}
