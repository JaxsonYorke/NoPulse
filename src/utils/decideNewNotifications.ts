import { NotificationKind } from './notificationKinds';
import { NotificationSettings } from './notificationSettings';
import { halifaxParts } from './halifaxTime';

// Something the background check found in a course: an announcement, a posted grade, new feedback.
export type FoundThing = {
  // Says what it is and where, for example "news:123:456". The same thing always has the same key.
  key: string;
  kind: NotificationKind;
  courseId: string;
  title: string;
};

export const maxNotificationsPerHour = 5;

// Quiet hours (decision 0023): 10 PM to 7 AM Dal time. Reminders the person set themself are not held back, but the
// check only posts new announcements and grades, so it simply waits.
export function isQuietHour(now: number): boolean {
  const { hour } = halifaxParts(now);
  return hour >= 22 || hour < 7;
}

export type CheckDecision = {
  toPost: FoundThing[];
  // Keys to remember as seen: the ones posted, the ones silenced by a setting, and a course's first look (the baseline).
  toMarkSeen: string[];
};

export const baselineKey = (courseId: string) => `baseline:${courseId}`;

// Pure: decides what to do with what was found. A course looked at for the first time only records what is already there,
// so a first run does not announce everything. A kind the person turned off is recorded without a notification. Quiet
// hours and the hourly cap leave a thing unseen, so a later check posts it.
export function decideNewNotifications(
  found: FoundThing[],
  seenKeys: Set<string>,
  settings: NotificationSettings,
  now: number,
  postedInLastHour: number,
): CheckDecision {
  const toPost: FoundThing[] = [];
  const toMarkSeen: string[] = [];
  const isQuiet = isQuietHour(now);
  let room = Math.max(0, maxNotificationsPerHour - postedInLastHour);

  for (const thing of found) {
    if (seenKeys.has(thing.key)) continue;
    if (!seenKeys.has(baselineKey(thing.courseId))) {
      toMarkSeen.push(thing.key);
      continue;
    }
    if (settings.isOff[thing.kind] || settings.mutedCourseIds.includes(thing.courseId)) {
      toMarkSeen.push(thing.key);
      continue;
    }
    if (isQuiet || room === 0) continue;
    toPost.push(thing);
    toMarkSeen.push(thing.key);
    room -= 1;
  }
  return { toPost, toMarkSeen };
}
