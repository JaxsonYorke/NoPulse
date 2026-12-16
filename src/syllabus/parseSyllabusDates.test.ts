import { parseSyllabusDates } from './parseSyllabusDates';

describe('parseSyllabusDates', () => {
  it('reads month-first and day-first dates without a year', () => {
    const [first, second] = parseSyllabusDates(['Progress Report #1 due Sep 13', 'Final Video 5th of December']);
    expect(first.dates).toEqual([{ month: 9, day: 13, year: undefined }]);
    expect(first.role).toBe('due');
    expect(first.label).toBe('Progress Report #1');
    expect(second.dates[0]).toMatchObject({ month: 12, day: 5 });
  });

  it('reads a year, ISO dates and month-first slash dates', () => {
    const entries = parseSyllabusDates(['Quiz 1 - October 3, 2026', 'Essay 2026-11-14', 'Midterm 10/30']);
    expect(entries[0].dates[0]).toMatchObject({ month: 10, day: 3, year: 2026 });
    expect(entries[1].dates[0]).toMatchObject({ month: 11, day: 14, year: 2026 });
    expect(entries[2].dates[0]).toMatchObject({ month: 10, day: 30 });
  });

  it('treats two dates in a row as opens then due, marked as a guess', () => {
    const [entry] = parseSyllabusDates(['Progress Report #2 | Oct 4 | Oct 31']);
    expect(entry.dates).toHaveLength(2);
    expect(entry.role).toBe('assigned');
    expect(entry.isGuess).toBe(true);
  });

  it('uses the words around a date to decide its role', () => {
    const entries = parseSyllabusDates(['Assignment 3 assigned Sep 20', 'Assignment 3 due Oct 4']);
    expect(entries.map((entry) => entry.role)).toEqual(['assigned', 'due']);
  });

  it('gives a date that stands alone the line above as its label', () => {
    const [entry] = parseSyllabusDates(['Presentation Outline & Draft Slides', 'Nov 14']);
    expect(entry.label).toBe('Presentation Outline & Draft Slides');
  });

  it('ignores impossible dates and plain numbers', () => {
    expect(parseSyllabusDates(['Room 13/45', 'Worth 30 points', 'May the best win'])).toEqual([]);
  });
});
