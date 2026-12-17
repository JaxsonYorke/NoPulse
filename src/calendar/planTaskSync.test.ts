import { DueItem } from '../types/dueItem';
import { ExistingTask, itemIdFromNotes, planTaskSync, taskBodyFor } from './planTaskSync';

const course = { id: '1', name: 'Sample Course', prefix: 'SMPL', code: 'SMPL 3101', hue: 10 };
function item(id: string, over: Partial<DueItem> = {}): DueItem {
  return {
    id,
    title: 'Assignment 3',
    type: 'assignment',
    course,
    group: 'Today',
    // 11:59 PM on 19 Dec in Halifax (UTC-4 in winter).
    dueAt: Date.UTC(2026, 11, 20, 3, 59),
    dayOffset: 3,
    dueLabel: '11:59 PM',
    dueTime: '11:59 PM',
    isOverdue: false,
    isSoon: false,
    submittedDate: '',
    ...over,
  } as DueItem;
}
function existingFrom(body: ReturnType<typeof taskBodyFor>, id = 't1', isDone = false): ExistingTask {
  return {
    id,
    itemId: body.itemId,
    title: body.title,
    notes: body.notes,
    deadline: body.deadline,
    isDone,
    scheduled: body.scheduled,
  };
}
const longAgo = 0;

describe('taskBodyFor', () => {
  it('puts the course first and the due time last, on the Halifax day', () => {
    const body = taskBodyFor(item('a'));
    expect(body.title).toBe('SMPL 3101 · Assignment 3 (11:59 PM)');
    expect(body.deadline).toBe('2026-12-19');
    expect(body.scheduled).toBe('');
    expect(itemIdFromNotes(body.notes)).toBe('a');
    expect(body.isDone).toBe(false);
  });
});

describe('planTaskSync', () => {
  it('adds assignments and quizzes only', () => {
    const plan = planTaskSync(
      [item('a'), item('q', { type: 'quiz' }), item('d', { type: 'discussion' })],
      [],
      true,
      longAgo,
    );
    expect(plan.toAdd.map((body) => body.itemId)).toEqual(['a', 'q']);
  });

  it('leaves matching tasks alone and changes a moved one', () => {
    const body = taskBodyFor(item('a'));
    expect(planTaskSync([item('a')], [existingFrom(body)], true, longAgo)).toEqual({
      toAdd: [],
      toChange: [],
      toRemoveIds: [],
    });
    const moved = planTaskSync(
      [item('a', { dueAt: Date.UTC(2026, 11, 22, 3, 59) })],
      [existingFrom(body)],
      true,
      longAgo,
    );
    expect(moved.toChange).toHaveLength(1);
  });

  it('ticks a task when the work is submitted but never un-ticks one the person ticked', () => {
    const body = taskBodyFor(item('a'));
    const submitted = planTaskSync([item('a', { submittedDate: 'Dec 15' })], [existingFrom(body)], true, longAgo);
    expect(submitted.toChange[0].body.isDone).toBe(true);
    const ticked = existingFrom(body, 't1', true);
    expect(planTaskSync([item('a')], [ticked], true, longAgo)).toEqual({ toAdd: [], toChange: [], toRemoveIds: [] });
  });

  it('removes tasks whose item is gone, but not ones older than the window', () => {
    const body = taskBodyFor(item('a'));
    const old = { ...existingFrom(body, 't2'), itemId: 'old', deadline: '2020-01-01' };
    const plan = planTaskSync([], [existingFrom(body), old], true, Date.UTC(2026, 0, 1));
    expect(plan.toRemoveIds).toEqual(['t1']);
  });

  it('leaves past work out when includePast is off', () => {
    expect(planTaskSync([item('p', { dayOffset: -3 })], [], false, longAgo).toAdd).toEqual([]);
  });

  it('removes every task, however old, when the window starts at zero (tasks turned off)', () => {
    const body = taskBodyFor(item('a'));
    const old = { ...existingFrom(body, 't2'), itemId: 'old', deadline: '2020-01-01' };
    expect(planTaskSync([], [existingFrom(body), old], true, 0).toRemoveIds).toEqual(['t1', 't2']);
  });

  it('removes the extra copy when two tasks exist for one item', () => {
    const body = taskBodyFor(item('a'));
    const plan = planTaskSync([item('a')], [existingFrom(body, 't1'), existingFrom(body, 't2')], true, 0);
    expect(plan).toEqual({ toAdd: [], toChange: [], toRemoveIds: ['t2'] });
  });

  it('puts the day it opened in the scheduled field and the time in the notes', () => {
    // 9:00 AM on 13 Sep in Halifax (UTC-3 in summer).
    const body = taskBodyFor(item('a', { startsAt: Date.UTC(2026, 8, 13, 12, 0) }));
    expect(body.scheduled).toBe('2026-09-13');
    expect(body.notes).toContain('Opens Sep 13, 9:00 AM');
  });

  it('changes a task whose opening day changed or was cleared', () => {
    const withStart = taskBodyFor(item('a', { startsAt: Date.UTC(2026, 8, 13, 12, 0) }));
    const plan = planTaskSync([item('a')], [existingFrom(withStart)], true, 0);
    expect(plan.toChange).toHaveLength(1);
    expect(plan.toChange[0].body.scheduled).toBe('');
  });
});
