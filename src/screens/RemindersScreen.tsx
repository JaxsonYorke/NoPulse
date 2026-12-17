import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Text from '../components/ui/Text';

import BottomSheet from '../components/overlays/BottomSheet';
import CenteredMessage from '../components/layout/CenteredMessage';
import GroupTitle from '../components/ui/GroupTitle';
import ReminderRow from '../components/rows/ReminderRow';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import TextButton from '../components/ui/TextButton';
import TopBar from '../components/layout/TopBar';
import { useCourseColours } from '../hooks/useCourseColours';
import { useCoursesData } from '../hooks/useCoursesData';
import { useNow } from '../hooks/useNow';
import { useReminders } from '../hooks/useReminders';
import { useTheme } from '../hooks/useTheme';
import { Reminder } from '../db/reminders';
import { formatReminderTime, reminderGroupFor, ReminderGroup, reminderOptions } from '../utils/reminderOptions';
import { textSizes } from '../utils/theme';

const groups: ReminderGroup[] = ['Missed', 'Today', 'Tomorrow', 'Later'];

// Pushed from Today. Everything the student asked the app to remind them about, soonest first. Kept on the phone.
export default function RemindersScreen() {
  const { colors } = useTheme();
  const now = useNow();
  const { reminders, add, finish, remove, snooze } = useReminders();
  const { courses } = useCoursesData();
  const { getHue } = useCourseColours();
  const [sheetReminder, setSheetReminder] = useState<Reminder | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState('');

  function closeAdding() {
    setIsAdding(false);
    setDraft('');
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Reminders" action={<TextButton label="+ New" onPress={() => setIsAdding(true)} />} />
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        {reminders.length === 0 ? (
          <CenteredMessage
            icon="clock"
            title="No reminders"
            message="Add one from the ⋯ on any row, or with + New. They live on this phone."
          />
        ) : (
          groups.map((group) => {
            const rows = reminders.filter((reminder) => reminderGroupFor(reminder.remindAt, now) === group);
            if (rows.length === 0) return null;
            return (
              <View key={group}>
                <GroupTitle label={`${group} · ${rows.length}`} />
                {rows.map((reminder) => {
                  const course = courses.find((candidate) => candidate.id === reminder.courseId);
                  return (
                    <ReminderRow
                      key={reminder.id}
                      title={reminder.title}
                      courseCode={course?.code}
                      courseHue={course ? getHue(course) : undefined}
                      whenLabel={formatReminderTime(reminder.remindAt, now)}
                      isMissed={group === 'Missed'}
                      onFinish={() => finish(reminder.id)}
                      onPressMore={() => setSheetReminder(reminder)}
                    />
                  );
                })}
              </View>
            );
          })
        )}
      </ScrollView>

      <BottomSheet
        visible={sheetReminder !== null}
        title={sheetReminder?.title ?? ''}
        onClose={() => setSheetReminder(null)}
      >
        {[
          { label: 'Snooze for an hour', run: (id: number) => snooze(id, 'hour') },
          { label: 'Snooze until tomorrow, 9:00 AM', run: (id: number) => snooze(id, 'tomorrow') },
          { label: 'Delete this reminder', run: (id: number) => remove(id) },
        ].map((action) => (
          <SettingsRow
            key={action.label}
            noBorder
            icon={action.label.startsWith('Delete') ? 'close' : 'clock'}
            label={action.label}
            onPress={() => {
              if (sheetReminder) action.run(sheetReminder.id);
              setSheetReminder(null);
            }}
          />
        ))}
      </BottomSheet>

      <BottomSheet visible={isAdding} title="New reminder" onClose={closeAdding}>
        <Text style={[styles.subTitle, { color: colors.muted }]}>WHAT SHOULD I REMIND YOU ABOUT?</Text>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          autoFocus
          placeholder="For example: ask about the extension"
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            { backgroundColor: colors.surfaceRaised, borderColor: colors.line, color: colors.text },
          ]}
        />
        <Text style={[styles.subTitle, { color: colors.muted }]}>WHEN</Text>
        {reminderOptions.map((option) => (
          <SettingsRow
            key={option}
            noBorder
            icon="clock"
            label={option}
            isDimmed={draft.trim() === ''}
            onPress={
              draft.trim() === ''
                ? undefined
                : () => {
                    add(draft.trim(), option);
                    closeAdding();
                  }
            }
          />
        ))}
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingBottom: 12 },
  subTitle: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2,
    fontSize: textSizes.small,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  input: {
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 10,
    fontSize: textSizes.medium,
  },
});
