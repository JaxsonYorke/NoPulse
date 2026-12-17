import { formatHalifaxShortDate } from './halifaxTime';

const hour = 60 * 60 * 1000;
const day = 24 * hour;

// "2h ago", "yesterday", "3 days ago", "last week", then a short date (design: the Discussions rows).
export function timeAgo(timestamp: number, now: number): string {
  const elapsed = Math.max(0, now - timestamp);
  if (elapsed < hour) return 'just now';
  if (elapsed < day) return `${Math.floor(elapsed / hour)}h ago`;
  const days = Math.floor(elapsed / day);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 14) return 'last week';
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return formatHalifaxShortDate(timestamp);
}
