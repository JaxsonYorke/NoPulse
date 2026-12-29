import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import GroupTitle from '../components/ui/GroupTitle';
import Icon from '../components/ui/Icon';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import TopBar from '../components/layout/TopBar';
import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import { installedVersion, useAvailableUpdate } from '../hooks/useAvailableUpdate';
import { setDebugMode, useDebugMode } from '../hooks/useDebugMode';
import { useProfileData } from '../hooks/useProfileData';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

// Pushed from Profile. The icon is the app's own icon file, so it changes when the real app icon replaces it.
export default function AboutScreen() {
  const { colors } = useTheme();
  const { profile } = useProfileData();
  const navigation = useNavigation();
  const isDebugMode = useDebugMode();
  const [versionTaps, setVersionTaps] = useState(0);
  const { query: updateQuery } = useAvailableUpdate(false);

  // Seven taps on the version turn debug mode on, or off again if it is on.
  function tapVersion() {
    const taps = versionTaps + 1;
    if (taps >= 7) {
      setDebugMode(!isDebugMode);
      setVersionTaps(0);
    } else {
      setVersionTaps(taps);
    }
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="About" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
          <Image source={require('../../assets/icon.png')} style={styles.icon} />
          <Text style={[styles.name, { color: colors.text }]}>NoPulse</Text>
          <Pressable accessibilityRole="button" onPress={tapVersion}>
            <Text style={{ color: colors.muted, fontSize: textSizes.medium, marginTop: 2 }}>
              Version {installedVersion}
              {isDebugMode ? ' · debug mode on' : ''}
              {versionTaps >= 3
                ? ` · ${7 - versionTaps} taps to ${isDebugMode ? 'turn off' : 'turn on'} debug mode`
                : ''}
            </Text>
          </Pressable>
          <View style={[styles.chip, { backgroundColor: colors.surfaceRaised }]}>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              An unofficial app. Not made by Dal or D2L.
            </Text>
          </View>
        </View>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700', marginBottom: 2 }}>
            Your data
          </Text>
          <Text style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 21 }}>
            Everything this app shows comes from Dal Brightspace through your own sign-in, and is kept on this phone.
            Your courses, grades and notes are never sent to any other server, and the app never sees your password.
            Only error reports, and usage counts if you allow them, leave the phone (see Privacy).
          </Text>
        </View>
        <GroupTitle label="More" />
        <SettingsRow label="Signed in as" value={profile.userName} />
        <SettingsRow
          label="Open Brightspace in the browser"
          right={<Icon name="external" size={22} color={colors.muted} />}
          onPress={() => void Linking.openURL(brightspaceBaseUrl)}
        />
        <SettingsRow
          label="Update"
          value={updateQuery.data ? `${updateQuery.data.version} available` : undefined}
          showArrow
          onPress={() => navigation.navigate('Update')}
        />
        <SettingsRow label="Privacy" showArrow onPress={() => navigation.navigate('Privacy')} />
        <SettingsRow label="Open source licenses" showArrow onPress={() => navigation.navigate('Licenses')} />
        <SettingsRow
          label="Send feedback"
          right={<Icon name="external" size={22} color={colors.muted} />}
          onPress={() => navigation.navigate('Feedback')}
        />
        {isDebugMode ? (
          <>
            <SettingsRow label="Request log and limits" showArrow onPress={() => navigation.navigate('RequestLog')} />
            {/* Phase 3 testing page (decision 0024). Removed or hidden once the session numbers are in. */}
            <SettingsRow label="Session log (testing)" showArrow onPress={() => navigation.navigate('SessionLog')} />
            <SettingsRow label="Analytics (testing)" showArrow onPress={() => navigation.navigate('AnalyticsTest')} />
            <SettingsRow
              label="Syllabus reader (testing)"
              showArrow
              onPress={() => navigation.navigate('SyllabusDebug')}
            />
            <SettingsRow label="Data check (testing)" showArrow onPress={() => navigation.navigate('DataCheck')} />
          </>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', paddingTop: 24, paddingBottom: 16, paddingHorizontal: 16, borderBottomWidth: 1 },
  icon: { width: 88, height: 88, borderRadius: 19 },
  name: { fontSize: textSizes.title, fontWeight: '700', marginTop: 12 },
  chip: { marginTop: 12, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  card: { margin: 16, padding: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
});
