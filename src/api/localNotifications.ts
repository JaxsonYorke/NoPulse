import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { channelIdFor, NotificationKind, notificationKindInfo, notificationKinds } from '../utils/notificationKinds';
import { PlannedNotification } from '../utils/planNotifications';

// The only file that talks to Android's notification system (decision 0023). Everything is made on the phone: there is no server.

const importanceFor = {
  high: AndroidImportance.HIGH,
  default: AndroidImportance.DEFAULT,
  low: AndroidImportance.LOW,
};

// A notification that arrives while the app is open still shows, like any other app.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// One Android channel per kind, so the phone's own settings can mute a kind. Creating one that exists changes nothing.
export async function createNotificationChannels(): Promise<void> {
  await Promise.all(
    notificationKinds.map((kind) =>
      Notifications.setNotificationChannelAsync(channelIdFor(kind), {
        name: notificationKindInfo[kind].label,
        description: notificationKindInfo[kind].description,
        importance: importanceFor[notificationKindInfo[kind].importance],
        lightColor: '#FFD400',
      }),
    ),
  );
}

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

export async function getNotificationPermission(): Promise<NotificationPermission> {
  const status = await Notifications.getPermissionsAsync();
  if (status.granted) return 'granted';
  return status.canAskAgain ? 'undetermined' : 'denied';
}

// Android 13 and later ask at run time. A "no" twice means only the phone's own settings can change it.
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  const status = await Notifications.requestPermissionsAsync();
  if (status.granted) return 'granted';
  return status.canAskAgain ? 'undetermined' : 'denied';
}

// Replaces every alarm the phone holds with the planned set. Safe to run again: it always ends with exactly this set.
export async function replaceScheduledNotifications(planned: PlannedNotification[]): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const notification of planned) {
    await Notifications.scheduleNotificationAsync({
      identifier: notification.id,
      content: {
        title: notification.title,
        body: notification.body,
        data: { kind: notification.kind, itemId: notification.itemId ?? null },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notification.fireAt,
        channelId: channelIdFor(notification.kind),
      },
    });
  }
}

// Shows a notification now (the background check uses it for something new).
export async function showNotificationNow(
  kind: NotificationKind,
  title: string,
  body: string,
  data: Record<string, string | null> = {},
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { kind, ...data } },
    trigger: { channelId: channelIdFor(kind) },
  });
}

// For the debug page: one alarm a few seconds from now, through the same path as every real one.
export async function scheduleTestNotification(secondsFromNow: number): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: 'test',
    content: { title: 'NoPulse test', body: 'If you can read this, notifications work.', data: { kind: 'reminder' } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: Date.now() + secondsFromNow * 1000,
      channelId: channelIdFor('reminder'),
    },
  });
}
