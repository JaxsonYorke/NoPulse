import { DueItem } from '../types/dueItem';
import { ScreenStatus } from '../types/screenStatus';
import { fakeMinutesSinceUpdate, fakeStatus, getFakeDueItems } from '../utils/fakeData';

export type TodayData = { status: ScreenStatus; minutesSinceUpdate: number; items: DueItem[] };

// Fake for now. The real version will merge dropbox, quizzes and due items (see docs/guides/brightspace-api-findings.md).
export function useTodayData(): TodayData {
  return { status: fakeStatus, minutesSinceUpdate: fakeMinutesSinceUpdate, items: getFakeDueItems() };
}
