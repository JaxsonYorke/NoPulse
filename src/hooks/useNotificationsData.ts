import { NotificationItem } from '../types/notification';
import { ScreenStatus } from '../types/screenStatus';
import { fakeMinutesSinceUpdate, fakeStatus, getFakeNotifications } from '../utils/fakeData';

export type NotificationsData = { status: ScreenStatus; minutesSinceUpdate: number; notifications: NotificationItem[] };

// Fake for now. The app works these out itself, Brightspace has no notifications call that worked.
export function useNotificationsData(): NotificationsData {
  return { status: fakeStatus, minutesSinceUpdate: fakeMinutesSinceUpdate, notifications: getFakeNotifications() };
}
