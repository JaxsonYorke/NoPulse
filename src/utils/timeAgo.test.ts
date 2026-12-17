import { timeAgo } from './timeAgo';

const hour = 60 * 60 * 1000;
const day = 24 * hour;
const now = Date.UTC(2026, 11, 15, 12);

describe('timeAgo', () => {
  it('uses hours, yesterday, days and weeks', () => {
    expect(timeAgo(now - 10 * 60 * 1000, now)).toBe('just now');
    expect(timeAgo(now - 2 * hour, now)).toBe('2h ago');
    expect(timeAgo(now - 30 * hour, now)).toBe('yesterday');
    expect(timeAgo(now - 3 * day, now)).toBe('3 days ago');
    expect(timeAgo(now - 8 * day, now)).toBe('last week');
    expect(timeAgo(now - 21 * day, now)).toBe('3 weeks ago');
  });
});
