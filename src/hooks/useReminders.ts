import { useQuery, useQueryClient } from '@tanstack/react-query';

import { trackFeature } from '../api/analytics';
import {
  deleteReminder,
  deleteRemindersForItem,
  insertReminder,
  readAllReminders,
  Reminder,
  updateReminderTime,
} from '../db/reminders';
import { reminderTimeFor, snoozeOneHour } from '../utils/reminderOptions';

const queryKey = ['reminders'];
const noReminders: Reminder[] = [];

// The student's own reminders, saved on the phone (phase 4). They only show in the app for now; phase 6 makes them ring.
// Each change is written to the database and then the list is read again, so the screen always shows what is saved.
export function useReminders() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey, queryFn: readAllReminders, staleTime: Infinity });
  const reminders = query.data ?? noReminders;

  async function save(write: () => Promise<void>) {
    try {
      await write();
    } finally {
      await queryClient.invalidateQueries({ queryKey });
    }
  }

  // Makes (or replaces) the one reminder for an item, from a choice in reminderOptions. Null removes it.
  function setForItem(item: { id: string; title: string; courseId: string }, option: string | null) {
    return save(async () => {
      await deleteRemindersForItem(item.id);
      if (option) {
        await insertReminder({
          title: item.title,
          courseId: item.courseId,
          itemId: item.id,
          remindAt: reminderTimeFor(option, Date.now()),
        });
        trackFeature('reminder added');
      } else {
        trackFeature('reminder removed');
      }
    });
  }

  function add(title: string, option: string) {
    trackFeature('reminder added');
    return save(() => insertReminder({ title, remindAt: reminderTimeFor(option, Date.now()) }));
  }

  function finish(id: number) {
    trackFeature('reminder finished');
    return save(() => deleteReminder(id));
  }

  function remove(id: number) {
    trackFeature('reminder removed');
    return save(() => deleteReminder(id));
  }

  function snooze(id: number, until: 'hour' | 'tomorrow') {
    trackFeature('reminder snoozed');
    const now = Date.now();
    const remindAt = until === 'hour' ? snoozeOneHour(now) : reminderTimeFor('Tomorrow, 9:00 AM', now);
    return save(() => updateReminderTime(id, remindAt));
  }

  return { reminders, add, finish, remove, snooze, setForItem };
}
