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
    const plan = planCalendarSync([item('a')], [], { includePast: false, tasksOn: false });
    expect(plan.toAdd).toHaveLength(1);
    expect(plan.toAdd[0].summary).toBe('SMPL 3101 · Assignment 3');
    expect(plan.toAdd[0].endMs - plan.toAdd[0].startMs).toBe(30 * 60 * 1000);
  });

  it('leaves unchanged events alone and changes moved ones', () => {
    const body = planCalendarSync([item('a')], [], { includePast: false, tasksOn: false }).toAdd[0];
    expect(planCalendarSync([item('a')], [body], { includePast: false, tasksOn: false })).toEqual({
      toAdd: [],
      toChange: [],
      toRemoveIds: [],
    });
    const moved = planCalendarSync([item('a', { dueAt: body.endMs + 86400000 })], [body], {
      includePast: false,
      tasksOn: false,
    });
    expect(moved.toChange).toHaveLength(1);
  });

  it('removes events whose item is gone, overdue or past, and skips reminders', () => {
    const body = planCalendarSync([item('a')], [], { includePast: false, tasksOn: false }).toAdd[0];
    expect(planCalendarSync([], [body], { includePast: false, tasksOn: false }).toRemoveIds).toEqual([body.id]);
    expect(
      planCalendarSync([item('a', { dayOffset: -2 })], [body], { includePast: false, tasksOn: false }).toRemoveIds,
    ).toEqual([body.id]);
    expect(
      planCalendarSync([item('r', { type: 'reminder' })], [], { includePast: false, tasksOn: false }).toAdd,
    ).toEqual([]);
  });

  it('puts past and overdue items in only when includePast is on', () => {
    const past = item('p', { dayOffset: -10, group: 'Past' });
    expect(planCalendarSync([past], [], { includePast: false, tasksOn: false }).toAdd).toEqual([]);
    expect(planCalendarSync([past], [], { includePast: true, tasksOn: false }).toAdd).toHaveLength(1);
    const body = planCalendarSync([past], [], { includePast: true, tasksOn: false }).toAdd[0];
    expect(planCalendarSync([], [body], { includePast: false, tasksOn: false }).toRemoveIds).toEqual([body.id]);
  });

  it('ticks an item once it is submitted, as a change to the existing event', () => {
    const body = planCalendarSync([item('a')], [], { includePast: true, tasksOn: false }).toAdd[0];
    const done = planCalendarSync([item('a', { submittedDate: 'Dec 15' })], [body], {
      includePast: true,
      tasksOn: false,
    });
    expect(done.toChange).toHaveLength(1);
    expect(done.toChange[0].summary).toBe('✓ SMPL 3101 · Assignment 3');
    expect(done.toChange[0].description).toContain('Submitted Dec 15');
  });

  it('leaves assignments and quizzes out of the calendar when tasks are on, and removes their old events', () => {
    const body = planCalendarSync([item('a')], [], { includePast: true, tasksOn: false }).toAdd[0];
    const withTasks = { includePast: true, tasksOn: true };
    expect(planCalendarSync([item('a')], [], withTasks).toAdd).toEqual([]);
    expect(planCalendarSync([item('a')], [body], withTasks).toRemoveIds).toEqual([body.id]);
    expect(planCalendarSync([item('d', { type: 'discussion' })], [], withTasks).toAdd).toHaveLength(1);
  });
});
