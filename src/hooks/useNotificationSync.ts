import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  createNotificationChannels,
  getNotificationPermission,
  replaceScheduledNotifications,
  requestNotificationPermission,
} from '../api/localNotifications';
import { runNotificationCheck } from '../repository/notificationCheckRepository';
import { readNotificationSettings } from '../db/notificationSettings';
import { defaultNotificationSettings } from '../utils/notificationSettings';
import { useReminders } from './useReminders';
import { DueItem } from '../types/dueItem';
import { planNotifications } from '../utils/planNotifications';

// Keeps the phone's alarms in step with what Today knows (phase 6): a due-soon alert for each unfinished item, and the
// person's own reminders. Runs whenever the items, the done ticks, the reminders or the settings change. It also makes the
// channels and asks for permission the first time (Android 13 and later ask at run time).
export function useNotificationSync(items: DueItem[], doneIds: Set<string>) {
  const { reminders } = useReminders();
  const settingsQuery = useQuery({
    queryKey: ['notificationSettings'],
    queryFn: readNotificationSettings,
    staleTime: Infinity,
  });
  const settings = settingsQuery.data ?? defaultNotificationSettings;
  const isSettingsReady = settingsQuery.data !== undefined;

  // Looks for new announcements, grades and feedback once each time the app opens, as well as in the background. A failure
  // here is already reported where the request is made, and the next check tries again.
  useEffect(() => {
    runNotificationCheck().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!isSettingsReady) return;
    let isCancelled = false;
    (async () => {
      await createNotificationChannels();
      let permission = await getNotificationPermission();
      if (permission === 'undetermined') permission = await requestNotificationPermission();
      if (isCancelled || permission !== 'granted') return;
      await replaceScheduledNotifications(planNotifications(items, doneIds, reminders, settings, Date.now()));
    })().catch(() => undefined);
    return () => {
      isCancelled = true;
    };
  }, [items, doneIds, reminders, settings, isSettingsReady]);
}
