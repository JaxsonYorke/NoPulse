import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import NoticeCard from '../components/ui/NoticeCard';
import SettingsRow from '../components/rows/SettingsRow';
import PrimaryButton from '../components/ui/PrimaryButton';
import TextButton from '../components/ui/TextButton';
import { allowGoogleTasks, connectGoogle, connectedGoogleEmail, disconnectGoogle } from '../calendar/googleAuth';
import { calendarLastSyncSetting, syncBrightspaceCalendar } from '../calendar/syncBrightspaceCalendar';
import { readSetting } from '../db/settings';
import { useCalendarSourceItems } from '../hooks/useCalendarSync';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

// Pushed from Profile (decision 0036): sign in to Google, and the "Brightspace" calendar is kept in step with what Today lists.
export default function CalendarSyncScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { items, status, syncOn, includePast, tasksOn } = useCalendarSourceItems();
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

  async function syncNow(tasksOnNow = tasksOn.value === 'on') {
    // The list is still loading (or switching to include past work); syncing it now would remove events that are not in it yet.
    if (status !== 'ready') {
      setMessage('Today is still loading. Try again in a moment.');
      return;
    }
    const result = await syncBrightspaceCalendar(items, {
      includePast: includePast.value === 'on',
      tasksOn: tasksOnNow,
    });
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
          message="The title, course code and due time of each item, to your own Google account only. The app can see and change only the calendar (and task list) it makes, never your other calendars or lists."
        />
        {email ? (
          <View style={styles.block}>
            <Text style={{ color: colors.text, fontSize: textSizes.medium }}>Connected as {email}</Text>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              {lastSync.data ? `Last synced ${new Date(Number(lastSync.data)).toLocaleString()}` : 'Not synced yet'}. It
              updates by itself when Today changes.
            </Text>
            <SettingsRow
              label="Include past work"
              subLabel="Handed-in and overdue work from the last 90 days, with a tick once it is submitted. Off keeps only today and later."
              right={
                <Switch
                  value={includePast.value === 'on'}
                  onValueChange={(value) => void includePast.setValue(value ? 'on' : 'off')}
                  trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
                  thumbColor={includePast.value === 'on' ? colors.accentText : colors.muted}
                />
              }
            />
            <SettingsRow
              label="Assignments and quizzes as tasks"
              subLabel="They go in a Brightspace task list in Google Tasks (shown in Google Calendar) instead of the calendar, with the due day as the task's deadline, ticked when you submit. Google keeps only the day, so the time is in the title. Asks Google for Tasks access."
              right={
                <Switch
                  value={tasksOn.value === 'on'}
                  onValueChange={(value) =>
                    void run(async () => {
                      if (value && !(await allowGoogleTasks())) return;
                      await tasksOn.setValue(value ? 'on' : 'off');
                      // Done now rather than left to Today, so turning it off really removes the tasks. It can take a few
                      // minutes with many tasks (Google allows 30 changes a minute), and the switch waits until it is done.
                      await syncNow(value);
                    })
                  }
                  trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
                  thumbColor={tasksOn.value === 'on' ? colors.accentText : colors.muted}
                />
              }
            />
            <PrimaryButton label={isBusy ? 'Syncing…' : 'Sync now'} onPress={() => void run(syncNow)} />
            <TextButton
              label="Disconnect"
              onPress={() =>
                void run(async () => {
                  await syncOn.setValue('off');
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
                  await syncOn.setValue('on');
                  // Today (still open underneath) makes the first sync once its list has loaded.
                  setMessage(
                    'Connected. The first sync runs from Today in a moment; press Sync now to see the result.',
                  );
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
