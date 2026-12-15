import { NotificationSettings } from './notificationSettings';
import { Reminder } from '../db/reminders';
import { DueItem } from '../types/dueItem';
import { NotificationKind } from './notificationKinds';

// One notification the phone should show at a time. The phone's alarm service shows it, so no code has to be running then.
export type PlannedNotification = {
  // Stable, so planning again replaces the same alarm instead of adding a second one.
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  fireAt: number;
  // The Today item it is about, so a tap can open it later.
  itemId?: string;
};

const millisecondsPerHour = 3600000;
// The phone keeps every alarm it is given, so only the near ones are planned and the rest are planned when the app next runs.
const planAheadDays = 14;
const maximumPlanned = 60;

// Only types that have a due time worth an alert. A discussion topic or an event can have one too.
function leadLabel(hours: number): string {
  if (hours < 24) return hours === 1 ? 'in 1 hour' : `in ${hours} hours`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'tomorrow' : `in ${days} days`;
}

// Works out every alarm the phone should hold: a due-soon alert for each lead time on each unfinished, upcoming item, and one
// alarm for each of the person's own reminders. Planning again after a change replaces the old set.
export function planNotifications(
  items: DueItem[],
  doneIds: Set<string>,
  reminders: Reminder[],
  settings: NotificationSettings,
  now: number,
): PlannedNotification[] {
  const planned: PlannedNotification[] = [];
  const horizon = now + planAheadDays * 24 * millisecondsPerHour;

  if (!settings.isOff.due) {
    for (const item of items) {
      if (item.type === 'reminder' || item.isOverdue || doneIds.has(item.id) || item.submittedDate) continue;
      if (settings.mutedCourseIds.includes(item.course.id)) continue;
      for (const hours of settings.dueLeadHours) {
        const fireAt = item.dueAt - hours * millisecondsPerHour;
        if (fireAt <= now || fireAt > horizon) continue;
        planned.push({
          id: `due:${item.id}:${hours}`,
          kind: 'due',
          title: `${item.title} is due ${leadLabel(hours)}`,
          body: `${item.course.code} · ${item.dueTime}`,
          fireAt,
          itemId: item.id,
        });
      }
    }
  }

  // Reminders ring even for a muted course (the person set them on purpose); only their own switch turns them off.
  for (const reminder of reminders) {
    if (settings.isOff.reminder) continue;
    if (reminder.remindAt <= now) continue;
    planned.push({
      id: `reminder:${reminder.id}`,
      kind: 'reminder',
      title: 'Reminder',
      body: reminder.title,
      fireAt: reminder.remindAt,
      itemId: reminder.itemId,
    });
  }

  return planned.sort((a, b) => a.fireAt - b.fireAt).slice(0, maximumPlanned);
}
