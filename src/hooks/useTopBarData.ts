import { fakeUnreadNotificationCount, getFakeProfile } from '../utils/fakeData';

// Fake for now. The initials come from who-am-I, the count from the notifications screen's data.
export function useTopBarData(): { initials: string; unreadCount: number } {
  return { initials: getFakeProfile().initials, unreadCount: fakeUnreadNotificationCount };
}
