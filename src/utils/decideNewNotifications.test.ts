import { baselineKey, decideNewNotifications, FoundThing, isQuietHour } from './decideNewNotifications';
import { defaultNotificationSettings } from './notificationSettings';
import { halifaxTimestamp } from './halifaxTime';

const noon = halifaxTimestamp(2026, 12, 15, 12, 0);
const midnight = halifaxTimestamp(2026, 12, 15, 23, 30);
const thing = (id: number, kind: FoundThing['kind'] = 'announcement'): FoundThing => ({
  key: `${kind}:1:${id}`,
  kind,
  courseId: '1',
  title: `Thing ${id}`,
});
const seenWithBaseline = (...keys: string[]) => new Set([baselineKey('1'), ...keys]);

describe('decideNewNotifications', () => {
  it('only records what is there on the first look at a course', () => {
    const decision = decideNewNotifications([thing(1), thing(2)], new Set(), defaultNotificationSettings, noon, 0);
    expect(decision.toPost).toEqual([]);
    expect(decision.toMarkSeen).toEqual(['announcement:1:1', 'announcement:1:2']);
  });

  it('posts something new after the baseline, and not what was seen', () => {
    const decision = decideNewNotifications(
      [thing(1), thing(2)],
      seenWithBaseline('announcement:1:1'),
      defaultNotificationSettings,
      noon,
      0,
    );
    expect(decision.toPost.map((item) => item.key)).toEqual(['announcement:1:2']);
    expect(decision.toMarkSeen).toEqual(['announcement:1:2']);
  });

  it('records but does not post a kind that is turned off', () => {
    const decision = decideNewNotifications(
      [thing(3)],
      seenWithBaseline(),
      { ...defaultNotificationSettings, isOff: { announcement: true } },
      noon,
      0,
    );
    expect(decision.toPost).toEqual([]);
    expect(decision.toMarkSeen).toEqual(['announcement:1:3']);
  });

  it('leaves things unseen during quiet hours', () => {
    const decision = decideNewNotifications([thing(4)], seenWithBaseline(), defaultNotificationSettings, midnight, 0);
    expect(decision).toEqual({ toPost: [], toMarkSeen: [] });
  });

  it('posts at most five an hour and leaves the rest for later', () => {
    const found = [1, 2, 3, 4].map((id) => thing(id));
    const decision = decideNewNotifications(found, seenWithBaseline(), defaultNotificationSettings, noon, 3);
    expect(decision.toPost).toHaveLength(2);
    expect(decision.toMarkSeen).toHaveLength(2);
  });

  it('knows the quiet hours', () => {
    expect(isQuietHour(midnight)).toBe(true);
    expect(isQuietHour(halifaxTimestamp(2026, 12, 15, 6, 59))).toBe(true);
    expect(isQuietHour(halifaxTimestamp(2026, 12, 15, 7, 0))).toBe(false);
    expect(isQuietHour(noon)).toBe(false);
  });

  it('marks things in a muted course seen without posting them', () => {
    const decision = decideNewNotifications(
      [thing(1)],
      seenWithBaseline(),
      { ...defaultNotificationSettings, mutedCourseIds: ['1'] },
      noon,
      0,
    );
    expect(decision.toPost).toEqual([]);
    expect(decision.toMarkSeen).toHaveLength(1);
  });
});
