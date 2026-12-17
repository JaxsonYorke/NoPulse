import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import Avatar from '../components/ui/Avatar';
import CenteredMessage from '../components/layout/CenteredMessage';
import ConfirmDialog from '../components/overlays/ConfirmDialog';
import GroupTitle from '../components/ui/GroupTitle';
import OfflineNotice from '../components/layout/OfflineNotice';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import { ProfileSkeleton } from '../components/ui/Skeletons';
import TopBar from '../components/layout/TopBar';
import { signOut } from '../repository/sessionRepository';
import { useAvailableUpdate } from '../hooks/useAvailableUpdate';
import { useProfileData } from '../hooks/useProfileData';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

// Pushed from the profile picture. Variant A, the big header, then the settings as rows that open their own pages.
export default function ProfileScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, profile } = useProfileData();
  const { query: updateQuery } = useAvailableUpdate(false);
  const [isConfirmingSignOut, setIsConfirmingSignOut] = useState(false);

  function renderContent() {
    if (status === 'loading') {
      return <ProfileSkeleton />;
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load your profile"
          message="Brightspace did not answer. Your settings are still saved on this phone."
          buttonLabel="Try again"
          onButtonPress={() => undefined}
        />
      );
    }
    return (
      <>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
          <Avatar initials={profile.initials} size={88} />
          <Text style={[styles.name, { color: colors.text }]}>{profile.name}</Text>
          <Text style={{ color: colors.muted, fontSize: textSizes.medium, marginTop: 2 }}>
            {profile.userName}
            {profile.pronouns ? ` · ${profile.pronouns}` : ''}
          </Text>
          <View style={[styles.chip, { backgroundColor: colors.surfaceRaised }]}>
            <View style={[styles.chipDot, { backgroundColor: colors.grade }]} />
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>Signed in to Dal Brightspace</Text>
          </View>
        </View>
        <GroupTitle label="Settings" />
        <SettingsRow
          icon="bell"
          label="Notifications"
          value={profile.notificationsSummary}
          showArrow
          onPress={() => navigation.navigate('NotificationSettings')}
        />
        <SettingsRow
          icon="moon"
          label="Appearance"
          value={profile.appearanceSummary}
          showArrow
          onPress={() => navigation.navigate('Appearance')}
        />
        <SettingsRow
          icon="today"
          label="Google Calendar"
          showArrow
          onPress={() => navigation.navigate('CalendarSync')}
        />
        <SettingsRow icon="download" label="Downloads" showArrow onPress={() => navigation.navigate('Downloads')} />
        {updateQuery.data ? (
          <SettingsRow
            icon="download"
            label="Update available"
            value={updateQuery.data.version}
            showArrow
            onPress={() => navigation.navigate('Update')}
          />
        ) : null}
        <SettingsRow icon="school" label="Your data" showArrow onPress={() => navigation.navigate('YourData')} />
        <SettingsRow icon="external" label="Send feedback" onPress={() => navigation.navigate('Feedback')} />
        <SettingsRow
          icon="refresh"
          label="Set up the app again"
          showArrow
          onPress={() => navigation.navigate('SetupAgain')}
        />
        <SettingsRow icon="info" label="About" showArrow onPress={() => navigation.navigate('About')} />
        <View style={styles.footer}>
          <PrimaryButton danger label="Sign out" onPress={() => setIsConfirmingSignOut(true)} />
        </View>
      </>
    );
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Profile" />
      {status === 'offline' ? (
        <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={() => undefined} />
      ) : null}
      <ScrollView style={{ backgroundColor: colors.background }}>{renderContent()}</ScrollView>
      <ConfirmDialog
        visible={isConfirmingSignOut}
        title="Sign out of Dal Brightspace?"
        message="You will need to sign in again. Your settings stay on this phone."
        confirmLabel="Sign out"
        onConfirm={() => {
          setIsConfirmingSignOut(false);
          signOut();
        }}
        onCancel={() => setIsConfirmingSignOut(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', paddingTop: 24, paddingBottom: 16, paddingHorizontal: 16, borderBottomWidth: 1 },
  name: { fontSize: textSizes.title, fontWeight: '700', marginTop: 12, textAlign: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  chipDot: { width: 8, height: 8, borderRadius: 4 },
  footer: { alignItems: 'center', padding: 24 },
});
