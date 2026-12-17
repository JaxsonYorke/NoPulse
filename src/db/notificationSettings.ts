// Saved as one JSON text in `settings`.
import { defaultNotificationSettings, NotificationSettings } from '../utils/notificationSettings';
import { readSetting, writeSetting } from './settings';

const settingKey = 'notification_settings';

export async function readNotificationSettings(): Promise<NotificationSettings> {
  const saved = await readSetting(settingKey);
  if (!saved) {
    return defaultNotificationSettings;
  }
  try {
    const parsed = JSON.parse(saved) as Partial<NotificationSettings>;
    return {
      isOff: parsed.isOff ?? {},
      mutedCourseIds: Array.isArray(parsed.mutedCourseIds) ? parsed.mutedCourseIds : [],
      dueLeadHours: Array.isArray(parsed.dueLeadHours) ? parsed.dueLeadHours : defaultNotificationSettings.dueLeadHours,
    };
  } catch {
    return defaultNotificationSettings;
  }
}

export async function writeNotificationSettings(settings: NotificationSettings): Promise<void> {
  await writeSetting(settingKey, JSON.stringify(settings));
}
