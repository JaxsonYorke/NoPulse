import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Linking, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Text from '../components/ui/Text';

import { getNotificationPermission, requestNotificationPermission } from '../api/localNotifications';
import GroupTitle from '../components/ui/GroupTitle';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import TextButton from '../components/ui/TextButton';
import TopBar from '../components/layout/TopBar';
import { readNotificationSettings, writeNotificationSettings } from '../db/notificationSettings';
import { useCoursesData } from '../hooks/useCoursesData';
import { useTheme } from '../hooks/useTheme';
import { NotificationKind } from '../utils/notificationKinds';
import { defaultNotificationSettings, NotificationSettings } from '../utils/notificationSettings';
import { textSizes } from '../utils/theme';

const kinds: { key: NotificationKind; label: string; description: string }[] = [
  { key: 'due', label: 'Due soon', description: 'Assignments, quizzes and other work coming due' },
  { key: 'reminder', label: 'My reminders', description: 'Reminders you set yourself' },
  { key: 'grade', label: 'New grades', description: 'When a grade is posted' },
  { key: 'announcement', label: 'Announcements', description: 'New posts from your instructors' },
];
const leadTimes = [
  { hours: 1, label: '1 hour' },
  { hours: 3, label: '3 hours' },
  { hours: 24, label: '1 day' },
  { hours: 48, label: '2 days' },
];

const settingsKey = ['notificationSettings'];
const permissionKey = ['notificationPermission'];

// Pushed from Profile. Choices are saved on the phone as soon as they change, and Today re-plans its alarms from them.
export default function NotificationSettingsScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({ queryKey: settingsKey, queryFn: readNotificationSettings, staleTime: Infinity });
  const permissionQuery = useQuery({ queryKey: permissionKey, queryFn: getNotificationPermission, staleTime: 0 });
  const settings = settingsQuery.data ?? defaultNotificationSettings;
  const { courses } = useCoursesData();
  const currentCourses = courses.filter((course) => course.canOpen && !course.isPast && !course.isHidden);
  const isBlocked = permissionQuery.data !== undefined && permissionQuery.data !== 'granted';

  async function save(next: NotificationSettings) {
    queryClient.setQueryData(settingsKey, next);
    await writeNotificationSettings(next);
  }

  function toggleKind(kind: NotificationKind, isOn: boolean) {
    save({ ...settings, isOff: { ...settings.isOff, [kind]: !isOn } }).catch(() => undefined);
  }

  function toggleCourse(courseId: string, isOn: boolean) {
    const muted = isOn
      ? settings.mutedCourseIds.filter((id) => id !== courseId)
      : [...settings.mutedCourseIds, courseId];
    save({ ...settings, mutedCourseIds: muted }).catch(() => undefined);
  }

  function toggleLeadTime(hours: number) {
    const isOn = settings.dueLeadHours.includes(hours);
    const next = isOn ? settings.dueLeadHours.filter((value) => value !== hours) : [...settings.dueLeadHours, hours];
    save({ ...settings, dueLeadHours: next.sort((a, b) => a - b) }).catch(() => undefined);
  }

  // Android only shows its own question while it still allows asking. After that only the phone's settings can change it.
  async function fixPermission() {
    if (permissionQuery.data === 'undetermined') {
      await requestNotificationPermission();
      await queryClient.invalidateQueries({ queryKey: permissionKey });
    } else {
      await Linking.openSettings();
    }
  }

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
              Turn them on to get alerts. Your choices below are saved, but nothing is shown until then.
            </Text>
            <TextButton
              label={permissionQuery.data === 'undetermined' ? 'Allow notifications' : 'Open phone settings'}
              onPress={() => {
                fixPermission().catch(() => undefined);
              }}
            />
          </View>
        ) : null}
        <GroupTitle label="Tell me about" />
        {kinds.map((kind) => {
          const isOn = !settings.isOff[kind.key];
          return (
            <SettingsRow
              key={kind.key}
              label={kind.label}
              subLabel={kind.description}
              isDimmed={isBlocked}
              right={
                <Switch
                  value={isOn}
                  onValueChange={(value) => toggleKind(kind.key, value)}
                  trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
                  thumbColor={isOn ? colors.accentText : colors.muted}
                />
              }
            />
          );
        })}
        {!settings.isOff.due ? (
          <>
            <GroupTitle label="Remind me before something is due" />
            {leadTimes.map((option) => (
              <SettingsRow
                key={option.hours}
                label={`${option.label} before`}
                isDimmed={isBlocked}
                isSelected={settings.dueLeadHours.includes(option.hours)}
                onPress={() => toggleLeadTime(option.hours)}
              />
            ))}
          </>
        ) : null}
        {currentCourses.length > 0 ? (
          <>
            <GroupTitle label="Courses" />
            {currentCourses.map((course) => {
              const isOn = !settings.mutedCourseIds.includes(course.id);
              return (
                <SettingsRow
                  key={course.id}
                  label={course.name}
                  subLabel={course.code}
                  isDimmed={isBlocked}
                  right={
                    <Switch
                      value={isOn}
                      onValueChange={(value) => toggleCourse(course.id, value)}
                      trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
                      thumbColor={isOn ? colors.accentText : colors.muted}
                    />
                  }
                />
              );
            })}
          </>
        ) : null}
        <Text style={[styles.note, { color: colors.muted }]}>
          Muting a course does not stop your own reminders. Checking for new grades and announcements while the app is
          closed only works while your sign-in is still valid, and Android may run it late.
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { margin: 16, padding: 14, borderRadius: 14, borderWidth: 1 },
  note: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, fontSize: textSizes.small },
});
