const monthNames = [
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
const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// For example "Monday, November 30".
export function formatLongDate(date: Date): string {
  return `${weekdayNames[date.getDay()]}, ${monthNames[date.getMonth()]} ${date.getDate()}`;
}

// For example "Mon, Dec 1".
export function formatShortDate(date: Date): string {
  return `${weekdayNames[date.getDay()].slice(0, 3)}, ${monthNames[date.getMonth()].slice(0, 3)} ${date.getDate()}`;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// "12 min ago", "3 h ago", "2 d ago".
export function formatAgo(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  if (rounded < 1) return 'just now';
  if (rounded < 60) return `${rounded} min ago`;
  if (rounded < 1440) return `${Math.floor(rounded / 60)} h ago`;
  return `${Math.floor(rounded / 1440)} d ago`;
}
