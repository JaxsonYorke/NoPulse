import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import {
  getNotificationPermission,
  requestNotificationPermission,
  scheduleTestNotification,
} from '../api/localNotifications';
import { forgetOneSeenAnnouncement } from '../db/notificationLog';
import { runNotificationCheck } from '../repository/notificationCheckRepository';
import { getAnalyticsStatus, sendTestError, sendTestFeature } from '../api/analytics';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import SettingsRow from '../components/rows/SettingsRow';
import GroupTitle from '../components/ui/GroupTitle';
import PrimaryButton from '../components/ui/PrimaryButton';
import { useAnalyticsConsent } from '../hooks/useAnalyticsConsent';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

// A debug page (decision 0033), reached from About when debug mode is on. It shows whether PostHog is running and sends
// one test error and one test usage count, so the owner can look for them in the PostHog dashboard. It also has a button
// that schedules a test notification through the real path.
export default function AnalyticsTestScreen() {
  const { colors } = useTheme();
  const isUsageAllowed = useAnalyticsConsent();
  const [message, setMessage] = useState('');
  const status = getAnalyticsStatus();

  async function send(action: () => Promise<void>, doneMessage: string) {
    setMessage('Sending...');
    try {
      await action();
      setMessage(doneMessage);
    } catch {
      setMessage('Sending failed. Check the phone is online.');
    }
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Analytics (testing)" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        <GroupTitle label="Status" />
        <SettingsRow label="Project key set" value={status.hasKey ? 'Yes' : 'No'} />
        <SettingsRow label="Development build" value={status.isDevelopmentBuild ? 'Yes' : 'No'} />
        <SettingsRow label="Running" value={status.isRunning ? 'Yes' : 'No'} />
        <SettingsRow label="Server" value={status.host.replace('https://', '')} />
        <SettingsRow label="Usage counts allowed" value={isUsageAllowed ? 'Yes' : 'No'} />
        <SettingsRow label="Random id" subLabel={status.anonymousId ?? 'none (not running)'} />
        <View style={styles.actions}>
          <PrimaryButton
            label="Send a test error"
            onPress={() => send(sendTestError, 'Sent. Look for "NoPulse analytics test error" in PostHog.')}
          />
          <PrimaryButton
            label="Send a test usage count"
            onPress={() =>
              send(
                sendTestFeature,
                isUsageAllowed
                  ? 'Sent. Look for "feature used" with "analytics test" in PostHog.'
                  : 'Not sent: usage counts are off. Turn them on in Privacy first.',
              )
            }
          />
          <PrimaryButton
            label="Notification in 10 seconds"
            onPress={async () => {
              let permission = await getNotificationPermission();
              if (permission === 'undetermined') permission = await requestNotificationPermission();
              if (permission !== 'granted') {
                setMessage('Notifications are off for NoPulse. Turn them on in the phone settings.');
                return;
              }
              await scheduleTestNotification(10);
              setMessage('Scheduled. Leave the app (press home) and wait 10 seconds.');
            }}
          />
          <PrimaryButton
            label="Check for new things now"
            onPress={async () => {
              setMessage('Checking...');
              await runNotificationCheck();
              setMessage('Checked. A new announcement, grade or feedback gives a notification.');
            }}
          />
          <PrimaryButton
            label="Forget one announcement, then check"
            onPress={async () => {
              const wasForgotten = await forgetOneSeenAnnouncement();
              setMessage(wasForgotten ? 'Checking...' : 'No announcement was seen yet. Run a check first.');
              if (!wasForgotten) return;
              await runNotificationCheck();
              setMessage('Checked. That announcement should now show as new.');
            }}
          />
          {message ? <Text style={{ color: colors.muted, fontSize: textSizes.medium }}>{message}</Text> : null}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  actions: { padding: 16, gap: 12 },
});
