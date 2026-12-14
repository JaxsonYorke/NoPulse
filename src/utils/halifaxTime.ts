// Brightspace sends every time in UTC. Dal's time zone is America/Halifax (organization info, test T4), so a due time
// reads the same as Brightspace shows it, even if the phone is somewhere else. Intl does the daylight-saving switch.
export const dalTimeZone = 'America/Halifax';

const partsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: dalTimeZone,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
});

export type HalifaxParts = { year: number; month: number; day: number; hour: number; minute: number };

export function halifaxParts(timestamp: number): HalifaxParts {
  const values: Record<string, number> = {};
  for (const part of partsFormatter.formatToParts(new Date(timestamp))) {
    if (part.type !== 'literal') {
      values[part.type] = Number(part.value);
    }
  }
  return { year: values.year, month: values.month, day: values.day, hour: values.hour, minute: values.minute };
}

const millisecondsPerDay = 86400000;

// How many calendar days (in Halifax) the time is from now. Today is 0, tomorrow 1, yesterday -1.
export function halifaxDayOffset(timestamp: number, now: number): number {
  const due = halifaxParts(timestamp);
  const current = halifaxParts(now);
  const dueDay = Date.UTC(due.year, due.month - 1, due.day);
  const currentDay = Date.UTC(current.year, current.month - 1, current.day);
  return Math.round((dueDay - currentDay) / millisecondsPerDay);
}

// For example "11:59 PM" or "9:00 AM".
export function formatHalifaxTime(timestamp: number): string {
  const { hour, minute } = halifaxParts(timestamp);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

const weekdayShortNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const monthShortNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// For example "Wed". Worked out from the Halifax calendar date, not the phone's.
export function halifaxWeekday(timestamp: number): string {
  const { year, month, day } = halifaxParts(timestamp);
  return weekdayShortNames[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

// For example "Nov 21".
export function formatHalifaxShortDate(timestamp: number): string {
  const { month, day } = halifaxParts(timestamp);
  return `${monthShortNames[month - 1]} ${day}`;
}

const monthLongNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const weekdayLongNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// For example "Mon, Dec 14" for a number of Halifax days from now. Worked out from the Halifax calendar, not the phone's.
export function formatHalifaxDayLabel(dayOffset: number, now: number): string {
  const { year, month, day } = halifaxParts(now);
  const date = new Date(Date.UTC(year, month - 1, day + dayOffset));
  return `${weekdayShortNames[date.getUTCDay()]}, ${monthShortNames[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

// For example "Monday, December 14" for today in Halifax.
export function formatHalifaxLongDate(now: number): string {
  const { year, month, day } = halifaxParts(now);
  const date = new Date(Date.UTC(year, month - 1, day));
  return `${weekdayLongNames[date.getUTCDay()]}, ${monthLongNames[month - 1]} ${day}`;
}

// The moment a Halifax wall-clock time happens, in milliseconds. The offset is looked up from Intl so the daylight-saving
// switch is right. Day numbers past the end of a month roll over (day 32 is the 1st of the next month).
export function halifaxTimestamp(year: number, month: number, day: number, hour: number, minute: number): number {
  const wanted = Date.UTC(year, month - 1, day, hour, minute);
  let guess = wanted;
  // Two passes settle it, also across the hour the clocks change.
  for (let pass = 0; pass < 2; pass += 1) {
    const shown = halifaxParts(guess);
    guess += wanted - Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute);
  }
  return guess;
}
