import { buildDueItems, buildReminderItems, DueSource } from './buildDueItems';

const course = { id: '1', name: 'Sample', prefix: 'SMPL', code: 'SMPL 3101', hue: 10 };
const now = Date.parse('2026-12-14T15:00:00Z'); // Monday 11:00 AM in Halifax
const hours = (count: number) => count * 3600000;

function source(id: string, dueAt: number, extra: Partial<DueSource> = {}): DueSource {
  return { id, title: id, type: 'assignment', courseId: '1', dueAt, ...extra };
}

describe('buildDueItems', () => {
  it('groups by Halifax day and words the due label like the design', () => {
    const items = buildDueItems(
      [
        source('tonight', Date.parse('2026-12-15T03:59:00Z')), // 11:59 PM today
        source('tomorrow', Date.parse('2026-12-15T13:00:00Z')), // 9:00 AM tomorrow
        source('friday', Date.parse('2026-12-19T03:59:00Z')), // Fri 11:59 PM... Thu in UTC
        source('later', Date.parse('2026-12-28T15:00:00Z')),
      ],
      [course],
      now,
    );
    expect(items.map((item) => [item.id, item.group, item.dueLabel])).toEqual([
      ['tonight', 'Today', '11:59 PM'],
      ['tomorrow', 'Tomorrow', '9:00 AM'],
      ['friday', 'This week', 'Fri 11:59 PM'],
      ['later', 'Later', 'Mon 11:00 AM'],
    ]);
  });

  it('marks unsubmitted late work overdue, and words how late', () => {
    const items = buildDueItems(
      [source('hours', now - hours(3)), source('day', now - hours(30)), source('days', now - hours(24 * 5))],
      [course],
      now,
    );
    expect(items.map((item) => [item.group, item.dueLabel, item.isOverdue])).toEqual([
      ['Overdue', '5 days ago', true],
      ['Overdue', '1 day ago', true],
      ['Overdue', '3 h ago', true],
    ]);
  });

  it('drops late work that was submitted, and late work older than the window', () => {
    const items = buildDueItems(
      [source('handed in', now - hours(30), { submittedAt: now - hours(40) }), source('ancient', now - hours(24 * 40))],
      [course],
      now,
    );
    expect(items).toEqual([]);
  });

  it('keeps submitted work that is still to come, with its date', () => {
    const items = buildDueItems(
      [source('early', now + hours(48), { submittedAt: Date.parse('2026-11-22T03:00:00Z') })],
      [course],
      now,
    );
    expect(items[0].submittedDate).toBe('Nov 21');
  });

  it('flags items due within a day as soon, and leaves out other courses and duplicates', () => {
    const items = buildDueItems(
      [
        source('soon', now + hours(5)),
        source('soon', now + hours(5)),
        source('not soon', now + hours(40)),
        source('hidden course', now + hours(5), { courseId: '2' }),
      ],
      [course],
      now,
    );
    expect(items.map((item) => [item.id, item.isSoon])).toEqual([
      ['soon', true],
      ['not soon', false],
    ]);
  });

  it('drops events that already started instead of calling them overdue', () => {
    const items = buildDueItems(
      [
        source('past event', now - hours(3), { type: 'event' }),
        source('later event', now + hours(3), { type: 'event' }),
      ],
      [course],
      now,
    );
    expect(items.map((item) => item.id)).toEqual(['later event']);
  });

  it('turns reminders into rows, missed ones overdue, with a Personal course when they have none', () => {
    const items = buildReminderItems(
      [
        { id: 1, title: 'Email the TA', remindAt: now - hours(30) },
        { id: 2, title: 'Submit it', courseId: '1', remindAt: now + hours(5) },
      ],
      [course],
      now,
    );
    expect(items.map((item) => [item.id, item.isOverdue, item.course.code, item.group])).toEqual([
      ['reminder:1', true, 'Personal', 'Overdue'],
      ['reminder:2', false, 'SMPL 3101', 'Today'],
    ]);
  });

  it('treats a graded assignment as handed in, even when the submission cannot be read', () => {
    const items = buildDueItems(
      [
        source('graded late', now - hours(30), { isGraded: true }),
        source('graded soon', now + hours(5), { isGraded: true }),
      ],
      [course],
      now,
    );
    expect(items.map((item) => item.id)).toEqual(['graded soon']);
  });

  describe('past work (the Past switch)', () => {
    const days = (count: number) => hours(24 * count);
    const sources = [
      source('handed in', now - days(3), { submittedAt: now - days(4) }),
      source('graded', now - days(40), { isGraded: true }),
      source('ticked old', now - days(30)),
      source('unticked old', now - days(31)),
      source('too old', now - days(120), { submittedAt: now - days(121) }),
      source('old event', now - days(20), { type: 'event' }),
      source('coming', now + hours(5)),
    ];

    it('adds handed-in and ticked-done work from the last 90 days at the end, newest first', () => {
      const items = buildDueItems(sources, [course], now, { doneIds: new Set(['ticked old']) });
      expect(items.map((item) => [item.id, item.group])).toEqual([
        ['coming', 'Today'],
        ['handed in', 'Past'],
        ['ticked old', 'Past'],
        ['graded', 'Past'],
      ]);
    });

    it('adds nothing without the switch', () => {
      expect(buildDueItems(sources, [course], now).map((item) => item.id)).toEqual(['coming']);
    });
  });
});
