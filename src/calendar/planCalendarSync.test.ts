import { DueItem } from '../types/dueItem';
import { eventIdFor, planCalendarSync } from './planCalendarSync';

const course = { id: '1', name: 'Sample Course', prefix: 'SMPL', code: 'SMPL 3101', hue: 10 };
function item(id: string, over: Partial<DueItem> = {}): DueItem {
  return {
    id,
    title: 'Assignment 3',
    type: 'assignment',
    course,
    group: 'Today',
    dueAt: Date.UTC(2026, 11, 20, 3, 59),
    dayOffset: 4,
    dueLabel: '11:59 PM',
    dueTime: '11:59 PM',
    isOverdue: false,
    isSoon: false,
    submittedDate: '',
    ...over,
  } as DueItem;
}

describe('eventIdFor', () => {
  it('uses only characters Google accepts and is stable', () => {
    expect(eventIdFor('assignment:1:2')).toMatch(/^np[0-9a-f]+$/);
    expect(eventIdFor('a')).toBe(eventIdFor('a'));
    expect(eventIdFor('a')).not.toBe(eventIdFor('b'));
  });
});

describe('planCalendarSync', () => {
  it('adds new items and ends the event at the due time', () => {
    const plan = planCalendarSync([item('a')], []);
    expect(plan.toAdd).toHaveLength(1);
    expect(plan.toAdd[0].summary).toBe('Assignment 3 (SMPL 3101)');
    expect(plan.toAdd[0].endMs - plan.toAdd[0].startMs).toBe(30 * 60 * 1000);
  });

  it('leaves unchanged events alone and changes moved ones', () => {
    const body = planCalendarSync([item('a')], []).toAdd[0];
    expect(planCalendarSync([item('a')], [body])).toEqual({ toAdd: [], toChange: [], toRemoveIds: [] });
    const moved = planCalendarSync([item('a', { dueAt: body.endMs + 86400000 })], [body]);
    expect(moved.toChange).toHaveLength(1);
  });

  it('removes events whose item is gone, overdue or past, and skips reminders', () => {
    const body = planCalendarSync([item('a')], []).toAdd[0];
    expect(planCalendarSync([], [body]).toRemoveIds).toEqual([body.id]);
    expect(planCalendarSync([item('a', { dayOffset: -2 })], [body]).toRemoveIds).toEqual([body.id]);
    expect(planCalendarSync([item('r', { type: 'reminder' })], []).toAdd).toEqual([]);
  });
});
