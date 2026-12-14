import {
  formatHalifaxDayLabel,
  formatHalifaxTime,
  halifaxDayOffset,
  halifaxParts,
  halifaxTimestamp,
} from './halifaxTime';

// The reminder choices on the row sheet and the New reminder sheet. They are words, turned into a time by reminderTimeFor.
export const reminderOptions = ['Later today, 6:00 PM', 'Tomorrow, 9:00 AM', 'In 3 days, 9:00 AM'];

export const quickReminder = 'Tomorrow, 9:00 AM';

const millisecondsPerHour = 3600000;

// When a choice from reminderOptions rings, in Dal's time zone. "Later today" that has already passed means tomorrow.
export function reminderTimeFor(option: string, now: number): number {
  const { year, month, day } = halifaxParts(now);
  if (option === reminderOptions[0]) {
    const tonight = halifaxTimestamp(year, month, day, 18, 0);
    return tonight > now ? tonight : halifaxTimestamp(year, month, day + 1, 18, 0);
  }
  if (option === reminderOptions[2]) {
    return halifaxTimestamp(year, month, day + 3, 9, 0);
  }
  return halifaxTimestamp(year, month, day + 1, 9, 0);
}

export function snoozeOneHour(now: number): number {
  return now + millisecondsPerHour;
}

// For example "Today, 6:00 PM", "Yesterday, 5:00 PM" or "Fri, Dec 18, 9:00 AM".
export function formatReminderTime(timestamp: number, now: number): string {
  const offset = halifaxDayOffset(timestamp, now);
  const time = formatHalifaxTime(timestamp);
  if (offset === 0) return `Today, ${time}`;
  if (offset === 1) return `Tomorrow, ${time}`;
  if (offset === -1) return `Yesterday, ${time}`;
  return `${formatHalifaxDayLabel(offset, now)}, ${time}`;
}

export type ReminderGroup = 'Missed' | 'Today' | 'Tomorrow' | 'Later';

// A reminder whose time has passed is Missed until the student finishes or snoozes it.
export function reminderGroupFor(timestamp: number, now: number): ReminderGroup {
  if (timestamp <= now) return 'Missed';
  const offset = halifaxDayOffset(timestamp, now);
  if (offset <= 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  return 'Later';
}
