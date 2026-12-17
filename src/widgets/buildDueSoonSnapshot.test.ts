import { DueItem } from '../types/dueItem';
import { buildDueSoonSnapshot, withoutRow } from './buildDueSoonSnapshot';

const course = { id: '1', name: 'Sample', prefix: 'SMPL', code: 'SMPL 3101', hue: 10 };
function item(id: string, dueAt: number, extra: Partial<DueItem> = {}): DueItem {
  return {
    id,
    title: `Item ${id}`,
    type: 'assignment',
    course,
    group: 'Today',
    dueAt,
    dayOffset: 0,
    dueLabel: '11:59 PM',
    dueTime: '11:59 PM',
    isOverdue: false,
    isSoon: true,
    submittedDate: '',
    ...extra,
  };
}

describe('buildDueSoonSnapshot', () => {
  it('lists open work soonest first and leaves out done, handed-in, past and reminder items', () => {
    const snapshot = buildDueSoonSnapshot(
      [
        item('late', 300),
        item('early', 100),
        item('done', 50),
        item('handed in', 60, { submittedDate: 'Dec 4' }),
        item('old', 70, { group: 'Past' }),
        item('note to self', 80, { type: 'reminder' }),
      ],
      new Set(['done']),
      [],
      1000,
    );
    expect(snapshot.rows.map((row) => row.title)).toEqual(['Item early', 'Item late']);
    expect(snapshot.moreCount).toBe(0);
  });

  it('keeps eight rows and counts the rest, marking overdue ones', () => {
    const items = [1, 2, 3, 4, 5, 6].map((number) =>
      item(String(number), number, number === 1 ? { isOverdue: true, group: 'Overdue', dueLabel: '2 days ago' } : {}),
    );
    const snapshot = buildDueSoonSnapshot(items, new Set(), [], 1000);
    expect(snapshot.rows).toHaveLength(6);
    expect(snapshot.rows[0]).toMatchObject({ isOverdue: true, whenLabel: 'Overdue · 2 days ago' });
  });

  it('carries no grade data', () => {
    const snapshot = buildDueSoonSnapshot([item('1', 1)], new Set(), [], 1000);
    expect(Object.keys(snapshot.rows[0]).sort()).toEqual(['courseCode', 'id', 'isOverdue', 'title', 'whenLabel']);
  });

  it('stores up to eight rows and counts the rest', () => {
    const items = Array.from({ length: 11 }, (_, number) => item(String(number), number));
    const snapshot = buildDueSoonSnapshot(items, new Set(), [], 1000);
    expect(snapshot.rows).toHaveLength(8);
    expect(snapshot.moreCount).toBe(3);
  });

  it('counts unread notifications and keeps the latest three titles', () => {
    const notifications = [
      { title: 'A', courseCode: 'X 1', kind: 'news', isUnread: true },
      { title: 'B', courseCode: 'X 1', kind: 'grade', isUnread: false },
      { title: 'C', courseCode: 'X 2', kind: 'grade', isUnread: true },
      { title: 'D', courseCode: 'X 2', kind: 'news', isUnread: true },
      { title: 'E', courseCode: 'X 2', kind: 'news', isUnread: true },
    ];
    const snapshot = buildDueSoonSnapshot([], new Set(), notifications, 1000);
    expect(snapshot.unreadCount).toBe(4);
    expect(snapshot.latestUnread.map((entry) => entry.title)).toEqual(['A', 'C', 'D']);
    expect(snapshot.latestUnread[1].kindLabel).toBe('Grade');
  });

  it('drops a ticked row so the next one moves up', () => {
    const snapshot = buildDueSoonSnapshot([item('1', 1), item('2', 2)], new Set(), [], 1000);
    expect(withoutRow(snapshot, '1').rows.map((row) => row.id)).toEqual(['2']);
  });
});
