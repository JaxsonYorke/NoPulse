import { formatReminderTime, reminderGroupFor, reminderOptions, reminderTimeFor } from './reminderOptions';

const monday11am = Date.parse('2026-12-14T15:00:00Z'); // Monday 11:00 AM in Halifax

describe('reminder times', () => {
  it('turns the choices into Halifax times', () => {
    expect(new Date(reminderTimeFor(reminderOptions[0], monday11am)).toISOString()).toBe('2026-12-14T22:00:00.000Z');
    expect(new Date(reminderTimeFor(reminderOptions[1], monday11am)).toISOString()).toBe('2026-12-15T13:00:00.000Z');
    expect(new Date(reminderTimeFor(reminderOptions[2], monday11am)).toISOString()).toBe('2026-12-17T13:00:00.000Z');
  });

  it('moves "later today" to tomorrow evening when 6 PM has passed', () => {
    const eightPm = Date.parse('2026-12-15T00:00:00Z');
    expect(new Date(reminderTimeFor(reminderOptions[0], eightPm)).toISOString()).toBe('2026-12-15T22:00:00.000Z');
  });

  it('words times and groups them', () => {
    const tonight = reminderTimeFor(reminderOptions[0], monday11am);
    expect(formatReminderTime(tonight, monday11am)).toBe('Today, 6:00 PM');
    expect(formatReminderTime(monday11am - 18 * 3600000, monday11am)).toBe('Yesterday, 5:00 PM');
    expect(formatReminderTime(reminderTimeFor(reminderOptions[2], monday11am), monday11am)).toBe(
      'Thu, Dec 17, 9:00 AM',
    );
    expect(reminderGroupFor(monday11am - 1, monday11am)).toBe('Missed');
    expect(reminderGroupFor(tonight, monday11am)).toBe('Today');
    expect(reminderGroupFor(reminderTimeFor(reminderOptions[1], monday11am), monday11am)).toBe('Tomorrow');
    expect(reminderGroupFor(reminderTimeFor(reminderOptions[2], monday11am), monday11am)).toBe('Later');
  });
});
