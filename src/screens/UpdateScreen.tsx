import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import SettingsRow from '../components/rows/SettingsRow';
import GroupTitle from '../components/ui/GroupTitle';
import Pill from '../components/ui/Pill';
import PrimaryButton from '../components/ui/PrimaryButton';
import TextButton from '../components/ui/TextButton';
import { installedVersion, useAvailableUpdate } from '../hooks/useAvailableUpdate';
import { useTheme } from '../hooks/useTheme';
import { downloadAndInstallUpdate } from '../updates/installUpdate';
import { formatBytes } from '../files/storedFiles';
import { textSizes } from '../utils/theme';

// Opened from About (decision 0026): checks GitHub for a newer release, shows what changed, downloads the APK and hands it to
// Android's installer. The check sends nothing about the person. The first install asks Android for "install unknown apps".
export default function UpdateScreen() {
  const { colors } = useTheme();
  const { query, automatic, prereleases, skipVersion } = useAvailableUpdate(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const update = query.data;
  const isInstalling = progress !== null;

  async function install() {
    if (!update) return;
    setMessage('');
    setProgress(0);
    try {
      await downloadAndInstallUpdate(update, setProgress);
      setMessage(
        'Android is asking to install it. If it says installs are blocked, allow NoPulse in the settings it opens, then press the button again.',
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The update could not be installed.');
    } finally {
      setProgress(null);
    }
  }

  function toggle(label: string, subLabel: string, value: boolean, onChange: (next: boolean) => void) {
    return (
      <SettingsRow
        label={label}
        subLabel={subLabel}
        right={
          <Switch
            value={value}
            onValueChange={onChange}
            trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
            thumbColor={value ? colors.accentText : colors.muted}
          />
        }
      />
    );
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Update" />
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <Text style={{ color: colors.text, fontSize: textSizes.medium }}>You have version {installedVersion}.</Text>
        {query.isFetching ? (
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>Checking GitHub…</Text>
        ) : null}
        {query.isError ? (
          <Text style={{ color: colors.danger, fontSize: textSizes.small }}>
            Could not check for updates. Check your connection and try again.
          </Text>
        ) : null}
        {query.isSuccess && !update ? (
          <Text style={{ color: colors.text, fontSize: textSizes.medium }}>NoPulse is up to date.</Text>
        ) : null}
        {update ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <View style={styles.titleRow}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>Version {update.version}</Text>
              {update.isPrerelease ? <Pill label="Test version" /> : null}
            </View>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{formatBytes(update.apkBytes)}</Text>
            {update.notes ? (
              <Text style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 21 }}>{update.notes}</Text>
            ) : null}
            <PrimaryButton
              label={isInstalling ? `Downloading ${Math.round((progress ?? 0) * 100)}%` : 'Download and install'}
              onPress={() => void install()}
            />
            {!isInstalling ? (
              <TextButton label="Skip this version" onPress={() => void skipVersion(update.version)} />
            ) : null}
            {update.sha256 ? (
              <Text style={{ color: colors.muted, fontSize: textSizes.small }} selectable>
                SHA-256: {update.sha256}
              </Text>
            ) : null}
          </View>
        ) : null}
        {message ? (
          <Text style={{ color: colors.text, fontSize: textSizes.small, lineHeight: 19 }}>{message}</Text>
        ) : null}
        <TextButton label="Check again" onPress={() => void query.refetch()} />
        <GroupTitle label="Checking" />
        <View style={styles.fullWidth}>
          {toggle(
            'Check once a day',
            'When the app is opened. Off means only when you press Check again.',
            automatic.value === 'on',
            (value) => void automatic.setValue(value ? 'on' : 'off'),
          )}
          {toggle(
            'Include test versions',
            'Pre-releases the owner publishes before a full release.',
            prereleases.value === 'on',
            (value) => void prereleases.setValue(value ? 'on' : 'off'),
          )}
        </View>
        <Text style={{ color: colors.muted, fontSize: textSizes.small, lineHeight: 19 }}>
          NoPulse asks GitHub for its list of releases. That request carries nothing about you or your courses. Android
          only installs an update signed with the same key as this app.
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, paddingBottom: 48 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 10 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: textSizes.large, fontWeight: '700' },
  // The list rows run edge to edge, past the page's side padding.
  fullWidth: { marginHorizontal: -16 },
});
