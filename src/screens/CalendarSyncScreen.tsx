import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import NoticeCard from '../components/ui/NoticeCard';
import PrimaryButton from '../components/ui/PrimaryButton';
import TextButton from '../components/ui/TextButton';
import { connectGoogle, connectedGoogleEmail, disconnectGoogle } from '../calendar/googleAuth';
import {
  calendarLastSyncSetting,
  calendarSyncOnSetting,
  syncBrightspaceCalendar,
} from '../calendar/syncBrightspaceCalendar';
import { readSetting, writeSetting } from '../db/settings';
import { useTheme } from '../hooks/useTheme';
import { useTodayData } from '../hooks/useTodayData';
import { textSizes } from '../utils/theme';

// Pushed from Profile (decision 0036): sign in to Google, and the "Brightspace" calendar is kept in step with what Today lists.
export default function CalendarSyncScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const today = useTodayData();
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const account = useQuery({ queryKey: ['googleAccount'], queryFn: connectedGoogleEmail, staleTime: Infinity });
  const lastSync = useQuery({ queryKey: ['googleLastSync'], queryFn: () => readSetting(calendarLastSyncSetting) });
  const email = account.data;

  async function run(action: () => Promise<void>) {
    if (isBusy) return;
    setIsBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong.');
    } finally {
      setIsBusy(false);
      void queryClient.invalidateQueries({ queryKey: ['googleAccount'] });
      void queryClient.invalidateQueries({ queryKey: ['googleLastSync'] });
    }
  }

  async function syncNow() {
    const result = await syncBrightspaceCalendar(today.items);
    setMessage(`Done: ${result.added} added, ${result.changed} changed, ${result.removed} removed.`);
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Google Calendar" />
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <NoticeCard
          title="A Brightspace calendar in Google Calendar"
          message="Everything Today lists (assignments, quizzes, discussion posts, course events) is put in a calendar called Brightspace in your Google account, so it shows with the rest of your day even when a professor never added it to Brightspace's calendar."
        />
        <NoticeCard
          title="What goes to Google"
          message="The title, course code and due time of each item, to your own Google account only. The app can see and change only the calendar it makes, never your other calendars."
        />
        {email ? (
          <View style={styles.block}>
            <Text style={{ color: colors.text, fontSize: textSizes.medium }}>Connected as {email}</Text>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              {lastSync.data ? `Last synced ${new Date(Number(lastSync.data)).toLocaleString()}` : 'Not synced yet'}. It
              updates by itself when Today changes.
            </Text>
            <PrimaryButton label={isBusy ? 'Syncing…' : 'Sync now'} onPress={() => void run(syncNow)} />
            <TextButton
              label="Disconnect"
              onPress={() =>
                void run(async () => {
                  await writeSetting(calendarSyncOnSetting, 'off');
                  await disconnectGoogle();
                  setMessage(
                    'Disconnected. The Brightspace calendar stays in Google; delete it there if you do not want it.',
                  );
                })
              }
            />
          </View>
        ) : (
          <View style={styles.block}>
            <PrimaryButton
              label={isBusy ? 'Connecting…' : 'Connect Google Calendar'}
              onPress={() =>
                void run(async () => {
                  const connected = await connectGoogle();
                  if (!connected) return;
                  await writeSetting(calendarSyncOnSetting, 'on');
                  await syncNow();
                })
              }
            />
          </View>
        )}
        {message ? (
          <Text style={{ color: colors.muted, fontSize: textSizes.small, paddingHorizontal: 16 }}>{message}</Text>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  block: { padding: 16, gap: 12 },
});
