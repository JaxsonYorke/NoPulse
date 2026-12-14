import {
  formatHalifaxShortDate,
  formatHalifaxTime,
  formatHalifaxDayLabel,
  formatHalifaxLongDate,
  halifaxDayOffset,
  halifaxParts,
  halifaxTimestamp,
  halifaxWeekday,
} from './halifaxTime';

// Brightspace's UTC strings, turned into the numbers the app uses.
const at = (iso: string) => Date.parse(iso);

describe('Halifax time', () => {
  it('shows winter times in Atlantic standard time (UTC-4)', () => {
    // 2026-12-15 03:59 UTC is 11:59 PM on December 14 in Halifax (UTC-4 in winter).
    expect(halifaxParts(at('2026-12-15T03:59:00Z'))).toEqual({ year: 2026, month: 12, day: 14, hour: 23, minute: 59 });
    expect(formatHalifaxTime(at('2026-12-15T03:59:00Z'))).toBe('11:59 PM');
  });

  it('uses daylight time in summer (ADT, UTC-3)', () => {
    expect(formatHalifaxTime(at('2026-07-15T02:59:00Z'))).toBe('11:59 PM');
  });

  it('formats midnight and noon as 12 AM and 12 PM', () => {
    expect(formatHalifaxTime(at('2026-12-14T04:00:00Z'))).toBe('12:00 AM');
    expect(formatHalifaxTime(at('2026-12-14T16:00:00Z'))).toBe('12:00 PM');
  });

  it('counts calendar days in Halifax, not 24 hour blocks', () => {
    const now = at('2026-12-14T15:00:00Z'); // Monday 11:00 AM in Halifax
    expect(halifaxDayOffset(at('2026-12-15T03:59:00Z'), now)).toBe(0); // 11:59 PM tonight
    expect(halifaxDayOffset(at('2026-12-15T04:00:00Z'), now)).toBe(1); // 12:00 AM tomorrow
    expect(halifaxDayOffset(at('2026-12-13T20:00:00Z'), now)).toBe(-1);
    expect(halifaxDayOffset(at('2026-12-28T15:00:00Z'), now)).toBe(14);
  });

  it('names the weekday and short date from the Halifax calendar', () => {
    expect(halifaxWeekday(at('2026-12-15T03:59:00Z'))).toBe('Mon'); // still Monday in Halifax
    expect(formatHalifaxShortDate(at('2026-11-22T03:00:00Z'))).toBe('Nov 21');
  });

  it('words day labels from the Halifax calendar', () => {
    const now = at('2026-12-15T03:59:00Z'); // still Monday December 14 in Halifax
    expect(formatHalifaxLongDate(now)).toBe('Monday, December 14');
    expect(formatHalifaxDayLabel(0, now)).toBe('Mon, Dec 14');
    expect(formatHalifaxDayLabel(18, now)).toBe('Fri, Jan 1');
  });

  it('turns a Halifax clock time back into a moment, in winter and summer', () => {
    expect(new Date(halifaxTimestamp(2026, 12, 15, 9, 0)).toISOString()).toBe('2026-12-15T13:00:00.000Z');
    expect(new Date(halifaxTimestamp(2026, 7, 15, 9, 0)).toISOString()).toBe('2026-07-15T12:00:00.000Z');
    // Day 32 rolls into the next month.
    expect(new Date(halifaxTimestamp(2026, 12, 32, 9, 0)).toISOString()).toBe('2027-01-01T13:00:00.000Z');
  });
});
