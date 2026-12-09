import { Announcement } from '../types/announcement';
import { ScreenStatus } from '../types/screenStatus';
import { fakeMinutesSinceUpdate, fakeStatus, getFakeAnnouncements } from '../utils/fakeData';

export type InboxData = { status: ScreenStatus; minutesSinceUpdate: number; announcements: Announcement[] };

// Fake for now.
export function useInboxData(): InboxData {
  return { status: fakeStatus, minutesSinceUpdate: fakeMinutesSinceUpdate, announcements: getFakeAnnouncements() };
}
