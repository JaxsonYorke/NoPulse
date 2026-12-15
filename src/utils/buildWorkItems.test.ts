import { buildWorkItems, WorkSource } from './buildWorkItems';

const hour = 60 * 60 * 1000;
const day = 24 * hour;
const now = Date.parse('2026-12-15T15:00:00Z');

const sources: WorkSource[] = [
  { id: 'a', title: 'Late', type: 'assignment', dueAt: now - 2 * day },
  { id: 'b', title: 'Soon', type: 'assignment', dueAt: now + 2 * day },
  { id: 'c', title: 'Graded', type: 'assignment', dueAt: now - 10 * day, isGraded: true },
  { id: 'd', title: 'Handed in', type: 'assignment', dueAt: now - 5 * day, submittedAt: now - 6 * day },
  { id: 'e', title: 'No date', type: 'assignment' },
  { id: 'f', title: 'Old quiz', type: 'quiz', dueAt: now - 20 * day },
  { id: 'g', title: 'Ticked', type: 'assignment', dueAt: now - 3 * day },
];

describe('buildWorkItems', () => {
  const items = buildWorkItems(sources, { g: now }, now);
  const byId = Object.fromEntries(items.map((item) => [item.id, item]));

  it('gives each item the right status', () => {
    expect(byId.a.status).toBe('overdue');
    expect(byId.b.status).toBe('todo');
    expect(byId.c.status).toBe('graded');
    expect(byId.d.status).toBe('submitted');
    expect(byId.g.status).toBe('done');
    // A past-due quiz may have been taken, and attempts cannot be read.
    expect(byId.f.status).toBe('none');
  });

  it('orders the groups, with finished work newest first', () => {
    expect(items.map((item) => item.id)).toEqual(['a', 'b', 'e', 'g', 'd', 'c', 'f']);
    expect(byId.f.group).toBe('Finished');
  });
});
