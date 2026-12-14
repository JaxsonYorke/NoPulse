// Every usage count the app can send (decision 0033). This list is the whole system: a feature is counted by adding its
// fixed name here and calling `trackFeature('its name')`, a screen by being on the list of screen names. The names are
// plain words, never built from a course, grade, title or person. The filter drops any name that is not on these lists,
// so a mistake in a call cannot send anything else.
export const screenNames = [
  'Today',
  'Courses',
  'Grades',
  'Inbox',
  'Notifications',
  'Profile',
  'NotificationSettings',
  'Appearance',
  'About',
  'Privacy',
  'Reminders',
] as const;

export const featureNames = [
  'course colour changed',
  'course pinned',
  'course unpinned',
  'course hidden',
  'course unhidden',
  'course details edited',
  'signed out',
  'item marked done',
  'item marked not done',
  'note saved',
  'note removed',
  'reminder added',
  'reminder finished',
  'reminder snoozed',
  'reminder removed',
  'past work shown',
  'analytics test',
] as const;

// The kinds of Brightspace request that can be reported when Brightspace refuses one or answers in a shape the app does not
// expect. Only the kind and a status number are sent, never the address (it holds course and item numbers).
export const apiCallNames = [
  'courses',
  'assignments',
  'assignment submissions',
  'assignment submission page',
  'quizzes',
  'calendar events',
  'grades',
  'discussion forums',
  'discussion topics',
  'other',
] as const;

export type ScreenName = (typeof screenNames)[number];
export type FeatureName = (typeof featureNames)[number];

export type ApiCallName = (typeof apiCallNames)[number];
export const apiProblemEvent = 'api problem';

export function isApiCallName(value: unknown): value is ApiCallName {
  return (apiCallNames as readonly unknown[]).includes(value);
}

export const screenOpenedEvent = 'screen opened';
export const featureUsedEvent = 'feature used';

export function isScreenName(value: unknown): value is ScreenName {
  return (screenNames as readonly unknown[]).includes(value);
}

export function isFeatureName(value: unknown): value is FeatureName {
  return (featureNames as readonly unknown[]).includes(value);
}
