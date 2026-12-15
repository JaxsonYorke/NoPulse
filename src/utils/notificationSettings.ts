import { NotificationKind } from './notificationKinds';

// What the person chose on the Notification settings screen.
export type NotificationSettings = {
  // Kinds the person turned off. Reminders always ring, because they asked for them.
  isOff: Partial<Record<NotificationKind, boolean>>;
  // How many hours before something is due to be told. More than one can be on.
  dueLeadHours: number[];
  // Courses the person muted: nothing is scheduled or posted about them (their own reminders still ring).
  mutedCourseIds: string[];
};

export const defaultNotificationSettings: NotificationSettings = { isOff: {}, dueLeadHours: [24], mutedCourseIds: [] };
