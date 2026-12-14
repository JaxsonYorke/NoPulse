import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import GroupTitle from '../components/ui/GroupTitle';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import TextButton from '../components/ui/TextButton';
import TopBar from '../components/layout/TopBar';
import { useProfileData } from '../hooks/useProfileData';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

type NotifyKind = 'due' | 'grade' | 'news';

const kinds: { key: NotifyKind; label: string; description: string }[] = [
  { key: 'due', label: 'Due soon', description: 'Assignments, quizzes and other work coming due' },
  { key: 'grade', label: 'New grades', description: 'When a grade is posted' },
  { key: 'news', label: 'Announcements', description: 'New posts from your instructors' },
];
const leadTimes = ['1 hour', '3 hours', '1 day', '2 days'];

// Pushed from Profile. The choices are not saved yet (they go in the local database, phase 3).
export default function NotificationSettingsScreen() {
  const { colors } = useTheme();
  const { profile } = useProfileData();
  const [notify, setNotify] = useState<Record<NotifyKind, boolean>>({ due: true, grade: true, news: true });
  const [leadTime, setLeadTime] = useState('1 day');
  const isBlocked = profile.isNotificationPermissionBlocked;

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Notification settings" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        {isBlocked ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <Text style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700', marginBottom: 2 }}>
              Notifications are off for NoPulse on this phone
            </Text>
            <Text style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 21 }}>
              Turn them on in Android settings to get alerts. Your choices below are saved, but nothing is shown until
              then.
            </Text>
            {/* Opening the phone's own settings needs a native call that is not added yet. */}
            <TextButton label="Open phone settings" onPress={() => undefined} />
          </View>
        ) : null}
        <GroupTitle label="Tell me about" />
        {kinds.map((kind) => (
          <SettingsRow
            key={kind.key}
            label={kind.label}
            subLabel={kind.description}
            isDimmed={isBlocked}
            right={
              <Switch
                value={notify[kind.key]}
                onValueChange={(value) => setNotify((current) => ({ ...current, [kind.key]: value }))}
                trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
                thumbColor={notify[kind.key] ? colors.accentText : colors.muted}
              />
            }
          />
        ))}
        {notify.due ? (
          <>
            <GroupTitle label="Remind me before something is due" />
            {leadTimes.map((option) => (
              <SettingsRow
                key={option}
                label={`${option} before`}
                isDimmed={isBlocked}
                isSelected={leadTime === option}
                onPress={() => setLeadTime(option)}
              />
            ))}
          </>
        ) : null}
        <Text style={[styles.note, { color: colors.muted }]}>
          Checking for new grades and announcements while the app is closed only works while your sign-in is still
          valid.
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { margin: 16, padding: 14, borderRadius: 14, borderWidth: 1 },
  note: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, fontSize: textSizes.small },
});
