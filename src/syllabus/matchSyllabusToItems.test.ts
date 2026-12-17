import { DueItem } from '../types/dueItem';
import { matchSyllabusToItems, similarity } from './matchSyllabusToItems';
import { parseSyllabusDates } from './parseSyllabusDates';

const course = { id: '1', name: 'Sample', prefix: 'SMPL', code: 'SMPL 3101', hue: 10 };
function item(title: string, dueAt: number, startsAt?: number): DueItem {
  return {
    id: title,
    title,
    type: 'assignment',
    course,
    group: 'Today',
    dueAt,
    startsAt,
    dayOffset: 5,
    dueLabel: '',
    dueTime: '',
    isOverdue: false,
    isSoon: false,
    submittedDate: '',
  } as DueItem;
}
// 11:59 PM on Oct 2 in Halifax is Oct 3 in UTC.
const oct2 = Date.UTC(2026, 9, 3, 2, 59);
const sep13 = Date.UTC(2026, 8, 13, 12, 0);

describe('similarity', () => {
  it('needs the same number in the title and the line', () => {
    expect(similarity('Progress Report #1', 'Progress Report #2')).toBe(0);
    expect(similarity('Progress Report #1', 'Progress Report 1')).toBe(1);
  });
  it('is the share of title words found', () => {
    expect(similarity('Presentation Outline & Draft Slides', 'Presentation Outline')).toBeCloseTo(0.5);
  });
});

describe('matchSyllabusToItems', () => {
  it('matches a row with two dates and compares both to Brightspace', () => {
    const entries = parseSyllabusDates(['Progress Report #1 | Sep 13 | Oct 2']);
    const [match] = matchSyllabusToItems(entries, [item('Progress Report #1', oct2, sep13)]);
    expect(match.syllabusAssigned).toMatchObject({ month: 9, day: 13 });
    expect(match.dueAgrees).toBe(true);
    expect(match.startAgrees).toBe(true);
  });

  it('reports a due date that differs', () => {
    const entries = parseSyllabusDates(['Progress Report #1 due Oct 9']);
    const [match] = matchSyllabusToItems(entries, [item('Progress Report #1', oct2)]);
    expect(match.dueAgrees).toBe(false);
  });

  it('leaves an item with no matching line unmatched', () => {
    const entries = parseSyllabusDates(['Midterm exam Oct 20']);
    const [match] = matchSyllabusToItems(entries, [item('Progress Report #1', oct2)]);
    expect(match.entry).toBeNull();
    expect(match.dueAgrees).toBeNull();
  });
});
