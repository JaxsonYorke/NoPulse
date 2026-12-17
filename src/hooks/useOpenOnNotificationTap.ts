import { NavigationContainerRefWithCurrent } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect } from 'react';

import { notificationTargetFor } from '../utils/notificationTarget';

// A tap that started the app is handled only if the notification was shown within this long (the app can take a while to load).
const launchTapMaxAgeMs = 2 * 60 * 1000;

type Ref = NavigationContainerRefWithCurrent<ReactNavigation.RootParamList>;

// A tap on a notification opens the page it is about (the course, or Reminders). Also handles the tap that launched the app.
// Returns the function to call once the navigator is ready.
export function useOpenOnNotificationTap(navigationRef: Ref, isSignedIn: boolean) {
  const open = useCallback(
    (response: Notifications.NotificationResponse | null | undefined) => {
      if (!response || !isSignedIn || !navigationRef.isReady()) return;
      const target = notificationTargetFor(response.notification.request.content.data);
      if (!target) return;
      if (target.screen === 'Course') navigationRef.navigate('Course', { courseId: target.courseId });
      else navigationRef.navigate(target.screen);
    },
    [navigationRef, isSignedIn],
  );

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [open]);

  // The tap that started the app, once the navigator exists. Android keeps the last tap around, so it is cleared once handled, and
  // an old one (the app was opened some other way long after) is ignored.
  return useCallback(() => {
    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!response) return;
      void Notifications.clearLastNotificationResponseAsync();
      if (Date.now() - response.notification.date < launchTapMaxAgeMs) open(response);
    });
  }, [open]);
}
