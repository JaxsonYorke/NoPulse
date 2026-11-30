export type Profile = {
  name: string;
  userName: string;
  pronouns: string;
  initials: string;
  // Text shown at the right of the settings rows on the Profile screen.
  notificationsSummary: string;
  appearanceSummary: string;
  // True when the phone's own notification permission is off for this app.
  isNotificationPermissionBlocked: boolean;
};
