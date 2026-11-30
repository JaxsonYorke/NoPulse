export type Profile = {
  name: string;
  userName: string;
  // Brightspace does not give pronouns, so this stays empty until the owner can enter them.
  pronouns?: string;
  initials: string;
  // Text shown at the right of the settings rows on the Profile screen.
  notificationsSummary: string;
  appearanceSummary: string;
  // True when the phone's own notification permission is off for this app.
  isNotificationPermissionBlocked: boolean;
};
