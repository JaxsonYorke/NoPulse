import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { Directory, File } from 'expo-file-system';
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

// Pushed from Profile. A backup is a file saved to a folder the person picks (a OneDrive or Drive folder works, decision 0030),
// or text shared to somewhere safe. Restore reads a backup file or pasted text. Both use expo-file-system's own pickers.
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

  async function saveBackupFile() {
    setMessage('');
    try {
      const folder = await Directory.pickDirectoryAsync();
      const day = new Date().toISOString().slice(0, 10);
      folder.createFile(`nopulse-backup-${day}.json`, 'application/json').write(await createBackupText());
      setMessage('Saved the backup file.');
    } catch {
      // Closing the folder chooser without picking lands here too, so there is nothing to report.
    }
  }

  async function applyRestore(text: string) {
    const result = await restoreBackupText(text);
    if (!result.ok) {
      setMessage(result.reason);
      return;
    }
    setPasted('');
    await queryClient.invalidateQueries();
    setMessage(`Restored ${result.rowCount} saved items.`);
  }

  async function restoreFromFile() {
    setMessage('');
    try {
      const picked = await File.pickFileAsync();
      if (picked.canceled) return;
      await applyRestore(await picked.result.text());
    } catch {
      setMessage('Could not read that file.');
    }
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
          Everything here lives only on this phone. A backup holds your notes, done ticks, reminders, course names and
          colours, and settings. It does not hold your sign-in, your password, or anything from Brightspace.
        </Text>
        <Text style={[styles.heading, { color: colors.muted }]}>BACK UP</Text>
        <PrimaryButton label="Save a backup file" onPress={() => void saveBackupFile()} />
        <View style={styles.row}>
          <TextButton label="Or share the backup as text" onPress={() => void backUp()} />
        </View>
        <Text style={[styles.heading, { color: colors.muted }]}>RESTORE</Text>
        <PrimaryButton label="Restore from a file" onPress={() => void restoreFromFile()} />
        <Text style={[styles.body, { color: colors.muted }]}>Or paste a backup here:</Text>
        <TextInput
          value={pasted}
          onChangeText={setPasted}
          multiline
          placeholder="Paste a backup here"
          placeholderTextColor={colors.muted}
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.line, color: colors.text }]}
        />
        <TextButton label="Restore the pasted text" onPress={() => void applyRestore(pasted)} />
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
