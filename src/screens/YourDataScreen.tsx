import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import PrimaryButton from '../components/ui/PrimaryButton';
import TextButton from '../components/ui/TextButton';
import SettingsRow from '../components/rows/SettingsRow';
import { countSavedThings, createBackupText, deleteEverythingSaved, restoreBackupText } from '../db/backup';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

// Pushed from Profile. Backup is text you share to somewhere safe (a note, an email to yourself); restore is pasting it back.
// A file picker would need another package, so this is the plain way (decision to be confirmed by the owner).
export default function YourDataScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [pasted, setPasted] = useState('');
  const [message, setMessage] = useState('');
  const countsQuery = useQuery({ queryKey: ['savedCounts'], queryFn: countSavedThings });
  const counts = countsQuery.data;

  async function backUp() {
    setMessage('');
    try {
      await Share.share({ message: await createBackupText(), title: 'NoPulse backup' });
    } catch {
      setMessage('Could not make the backup.');
    }
  }

  async function restore() {
    const result = await restoreBackupText(pasted);
    if (!result.ok) {
      setMessage(result.reason);
      return;
    }
    setPasted('');
    await queryClient.invalidateQueries();
    setMessage(`Restored ${result.rowCount} saved items. Reminders are not part of a backup.`);
  }

  function confirmDelete() {
    Alert.alert(
      'Delete everything saved on this phone?',
      'This removes your notes, ticks, reminders, course names and colours, and settings. It cannot be undone. Your sign-in and Brightspace are not touched.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteEverythingSaved();
            await Notifications.cancelAllScheduledNotificationsAsync();
            await queryClient.invalidateQueries();
            setMessage('Everything saved on this phone was deleted.');
          },
        },
      ],
    );
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Your data" />
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>It stays on this phone</Text>
          <Text style={[styles.body, { color: colors.text }]}>
            Notes, reminders, colours, pins and layouts are kept only here. NoPulse sends nothing to any server. If the
            phone is lost or the app is deleted, so is all of this, unless you have a backup.
          </Text>
        </View>
        {counts ? (
          <>
            <Text style={[styles.heading, { color: colors.muted }]}>ON THIS PHONE</Text>
            <View style={styles.fullWidth}>
              <SettingsRow label="Notes" value={String(counts.notes)} />
              <SettingsRow label="Reminders" value={String(counts.reminders)} />
              <SettingsRow label="Course colours" value={String(counts.courseColours)} />
              <SettingsRow label="Pinned courses" value={String(counts.pinnedCourses)} />
              <SettingsRow label="Hidden courses" value={String(counts.hiddenCourses)} noBorder />
            </View>
          </>
        ) : null}
        <Text style={[styles.body, { color: colors.text }]}>
          Everything here lives only on this phone. A backup holds your notes, done ticks, course names and colours, and
          settings. It does not hold your sign-in, your password, or anything from Brightspace.
        </Text>
        <Text style={[styles.heading, { color: colors.muted }]}>BACK UP</Text>
        <PrimaryButton label="Share a backup" onPress={() => void backUp()} />
        <Text style={[styles.heading, { color: colors.muted }]}>RESTORE</Text>
        <TextInput
          value={pasted}
          onChangeText={setPasted}
          multiline
          placeholder="Paste a backup here"
          placeholderTextColor={colors.muted}
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.text }]}
        />
        <PrimaryButton label="Restore" onPress={() => void restore()} />
        <Text style={[styles.heading, { color: colors.muted }]}>DELETE</Text>
        <View style={styles.row}>
          <TextButton label="Delete everything saved on this phone" onPress={confirmDelete} />
        </View>
        {message ? <Text style={[styles.body, { color: colors.text }]}>{message}</Text> : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10 },
  body: { fontSize: textSizes.medium, lineHeight: 21 },
  heading: { fontSize: textSizes.small, fontWeight: '700', letterSpacing: 0.6, marginTop: 10 },
  input: {
    minHeight: 90,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    fontSize: textSizes.small,
    textAlignVertical: 'top',
  },
  row: { alignItems: 'flex-start' },
  // The list rows run edge to edge, past the page's side padding.
  fullWidth: { marginHorizontal: -16 },
  card: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
  cardTitle: { fontSize: textSizes.medium, fontWeight: '700' },
});
