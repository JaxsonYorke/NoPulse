import { planNotifications } from './planNotifications';
import { defaultNotificationSettings } from './notificationSettings';
import { DueItem } from '../types/dueItem';

const now = Date.parse('2026-12-14T15:00:00Z');
const hours = (count: number) => count * 3600000;
const course = { id: '1', name: 'Sample', prefix: 'SMPL', code: 'SMPL 3101', hue: 10 };

function item(id: string, dueAt: number, extra: Partial<DueItem> = {}): DueItem {
  return {
    id,
    title: id,
    type: 'assignment',
    course,
    group: 'Later',
    dueAt,
    dayOffset: 2,
    dueLabel: '',
    dueTime: '11:59 PM',
    isOverdue: false,
    isSoon: false,
    submittedDate: '',
    ...extra,
  };
}

describe('planNotifications', () => {
  it('plans no alarm for the persons own reminders when they are switched off', () => {
    const off = { ...defaultNotificationSettings, isOff: { reminder: true } };
    const reminder = { id: 1, title: 'Call', remindAt: now + hours(2) } as never;
    expect(planNotifications([], new Set(), [reminder], off, now)).toEqual([]);
    expect(planNotifications([], new Set(), [reminder], defaultNotificationSettings, now)).toHaveLength(1);
  });

  it('plans nothing for a muted course', () => {
    const muted = { ...defaultNotificationSettings, mutedCourseIds: [item('a', now).course.id] };
    expect(planNotifications([item('a', now + hours(30))], new Set(), [], muted, now)).toEqual([]);
  });

  it('plans a due-soon alert one lead time before each unfinished upcoming item', () => {
    const planned = planNotifications([item('a', now + hours(30))], new Set(), [], defaultNotificationSettings, now);
    expect(planned).toEqual([
      expect.objectContaining({ id: 'due:a:24', kind: 'due', fireAt: now + hours(6), title: 'a is due tomorrow' }),
    ]);
  });

  it('plans one alert per lead time, and skips ones already in the past', () => {
    const settings = { ...defaultNotificationSettings, dueLeadHours: [1, 3, 24] };
    const planned = planNotifications([item('a', now + hours(2))], new Set(), [], settings, now);
    expect(planned.map((alert) => alert.id)).toEqual(['due:a:1']);
  });

  it('skips done, submitted and overdue items, and everything when due-soon is off', () => {
    const items = [
      item('done', now + hours(30)),
      item('submitted', now + hours(30), { submittedDate: 'Dec 1' }),
      item('late', now + hours(30), { isOverdue: true }),
    ];
    expect(planNotifications(items, new Set(['done']), [], defaultNotificationSettings, now)).toEqual([]);
    const off = { ...defaultNotificationSettings, isOff: { due: true } };
    expect(planNotifications([item('a', now + hours(30))], new Set(), [], off, now)).toEqual([]);
  });

  it("always plans the person's own reminders, even with due-soon off, and not ones already past", () => {
    const off = { ...defaultNotificationSettings, isOff: { due: true } };
    const reminders = [
      { id: 1, title: 'Call Sam', remindAt: now + hours(1) },
      { id: 2, title: 'Old', remindAt: now - hours(1) },
    ];
    expect(planNotifications([], new Set(), reminders, off, now)).toEqual([
      expect.objectContaining({ id: 'reminder:1', kind: 'reminder', body: 'Call Sam' }),
    ]);
  });
});
