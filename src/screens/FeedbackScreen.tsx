import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import * as Application from 'expo-application';
import { Linking, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import BottomSheet from '../components/overlays/BottomSheet';
import SettingsRow from '../components/rows/SettingsRow';
import GroupTitle from '../components/ui/GroupTitle';
import Icon from '../components/ui/Icon';
import NoticeCard from '../components/ui/NoticeCard';
import PrimaryButton from '../components/ui/PrimaryButton';
import TextButton from '../components/ui/TextButton';
import TopBar from '../components/layout/TopBar';
import { useTheme } from '../hooks/useTheme';
import { FeedbackKind, feedbackKinds, feedbackUrl, reportsUrl } from '../utils/openFeedbackForm';
import { textSizes } from '../utils/theme';

type Target = FeedbackKind | 'list';

// Pushed from Profile, About and the feedback pop-up's "Write it myself" (design: FeedbackScreen, variant A). Two rows pick the
// kind, a sheet says where it goes, and the GitHub form opens in the browser. Nothing is posted until the person presses the
// button there.
export default function FeedbackScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const [includePhoneDetails, setIncludePhoneDetails] = useState(true);
  const [target, setTarget] = useState<Target | null>(null);
  // The screen the person came from is the one under this one in the stack.
  const routes = navigation.getState()?.routes ?? [];
  const cameFrom = routes.length > 1 ? routes[routes.length - 2].name : undefined;

  const url =
    target === 'list'
      ? reportsUrl
      : target
        ? feedbackUrl({ kind: target, includePhoneDetails, screenName: cameFrom })
        : '';

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Send feedback" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        <NoticeCard
          title="Tell me what to fix or add"
          message="Your feedback goes to this project's page on GitHub, where it can be tracked and answered. You need a free GitHub account to post."
        />
        <GroupTitle label="What do you want to tell me?" />
        <SettingsRow
          icon="info"
          label={feedbackKinds.bug.label}
          subLabel={feedbackKinds.bug.about}
          right={<Icon name="external" size={20} color={colors.muted} />}
          onPress={() => setTarget('bug')}
        />
        <SettingsRow
          icon="news"
          label={feedbackKinds.idea.label}
          subLabel={feedbackKinds.idea.about}
          right={<Icon name="external" size={20} color={colors.muted} />}
          onPress={() => setTarget('idea')}
        />
        <GroupTitle label="What is included" />
        <SettingsRow
          label="Phone details"
          subLabel={`App version ${Application.nativeApplicationVersion ?? '1.0.0'} · Android ${Platform.Version} · the screen you came from. Never your name, courses or grades.`}
          right={
            <Switch
              value={includePhoneDetails}
              onValueChange={setIncludePhoneDetails}
              trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
              thumbColor={includePhoneDetails ? colors.accentText : colors.muted}
            />
          }
        />
        <NoticeCard
          marginTop={16}
          title="Issues are public"
          message="Anyone can read them. Do not include your name, your grades, your course names or screenshots of Brightspace."
        />
        <GroupTitle label="Other ways" />
        <SettingsRow
          icon="search"
          label="See what others reported"
          subLabel="Check before you post, in case it is already there"
          right={<Icon name="external" size={20} color={colors.muted} />}
          onPress={() => setTarget('list')}
        />
        <View style={{ height: 16 }} />
      </ScrollView>
      <BottomSheet
        visible={target !== null}
        title={target === 'list' ? 'Open the reports on GitHub?' : 'Open GitHub to send this?'}
        onClose={() => setTarget(null)}
      >
        <Text style={[styles.note, { color: colors.text }]}>
          {target === 'list'
            ? 'This opens GitHub in your browser.'
            : `This opens GitHub in your browser, on a form for ${
                target ? feedbackKinds[target].word : ''
              }, with the app version and Android version filled in${
                includePhoneDetails ? '' : ' (switched off, so left out)'
              }. Nothing is sent until you press the green button there.`}
        </Text>
        <Text style={[styles.address, { color: colors.muted }]}>{url}</Text>
        <View style={styles.actions}>
          <TextButton label="Cancel" onPress={() => setTarget(null)} />
          <PrimaryButton
            label="Open GitHub"
            onPress={() => {
              setTarget(null);
              void Linking.openURL(url);
            }}
          />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: 16, paddingTop: 12, fontSize: textSizes.medium, lineHeight: 21 },
  address: { paddingHorizontal: 16, paddingTop: 8, fontSize: textSizes.small },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    alignItems: 'center',
  },
});
