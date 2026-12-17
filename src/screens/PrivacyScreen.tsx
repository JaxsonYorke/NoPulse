import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import Text from '../components/ui/Text';

import GroupTitle from '../components/ui/GroupTitle';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import TopBar from '../components/layout/TopBar';
import { setAnalyticsConsent, useAnalyticsConsent } from '../hooks/useAnalyticsConsent';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

// Pushed from About. In plain words, what leaves the phone (decision 0033). This text must stay true: any new thing that
// is sent means this page changes in the same commit. It is kept short enough to fit on one screen.
export default function PrivacyScreen() {
  const { colors } = useTheme();
  const isUsageAllowed = useAnalyticsConsent();

  function section(title: string, body: string) {
    return (
      <>
        <GroupTitle label={title} />
        <Text style={[styles.body, { color: colors.text }]}>{body}</Text>
      </>
    );
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Privacy" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700', marginBottom: 2 }}>
            The short version
          </Text>
          <Text style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 21 }}>
            Your courses, grades and notes stay on your phone. Only error reports leave it, and usage counts if you
            allow them.
          </Text>
        </View>
        {section(
          'Who it talks to',
          'Dal Brightspace, read only, with your own sign-in. GitHub, only to check for updates. PostHog, for the two things below. Google Calendar (and Google Tasks if you turn that on), only if you connect it, and only your own account. Nobody else.',
        )}
        {section(
          'Never sent',
          'Your password, grades, course names, assignments, announcements, notes, name or Dal user name. The one exception is the title, course code and due time of upcoming items, which go to your own Google calendar (or Google Tasks list) if you connect it.',
        )}
        <View style={styles.switchRow}>
          <SettingsRow
            label="Share how I use the app"
            subLabel="Which screens and features you use, under a random number made on your phone, not your Dal account. Off until you turn it on. Switch it off and nothing new is counted."
            noBorder
            right={
              <Switch
                value={isUsageAllowed}
                onValueChange={setAnalyticsConsent}
                trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
                thumbColor={isUsageAllowed ? colors.accentText : colors.muted}
              />
            }
          />
        </View>
        {section(
          'Error reports (always on)',
          "When the app breaks, it sends the kind of error, where in the app it happened, the app version, and your phone model, Android version, screen size, language and time zone. The error's own text is left out, because it could quote something from Brightspace. If Brightspace refuses a request, it also sends the kind of request and the status number, never which course. There is no switch, because a broken app cannot ask first.",
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { margin: 16, padding: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
  body: { fontSize: textSizes.medium, lineHeight: 21, paddingHorizontal: 16, paddingBottom: 8 },
  switchRow: { marginTop: 8 },
});
