import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import GroupTitle from '../components/ui/GroupTitle';
import PrimaryButton from '../components/ui/PrimaryButton';
import { setAnalyticsConsent } from '../hooks/useAnalyticsConsent';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

// Shown once, after a person signs in for the first time, until they answer (decision 0033). The design has ten pages;
// this is page 8, "Helping improve NoPulse", the only one built so far. Saving the answer, yes or no, is what makes the
// navigator move on to the app, so there is nothing to navigate to here.
export default function OnboardingScreen() {
  const { colors } = useTheme();
  const [isUsageAllowed, setIsUsageAllowed] = useState(false);

  return (
    <ScreenContainer>
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <Text style={[styles.heading, { color: colors.text }]}>Helping improve NoPulse</Text>
        <Text style={[styles.body, { color: colors.text }]}>
          Share which screens and features you use? Off until you turn it on. Change it any time in Profile, About,
          Privacy.
        </Text>
        <View style={styles.switchRow}>
          <SettingsRow
            label="Share how I use the app"
            subLabel="Which screens and features you use, under a random number made on your phone. Never your courses, grades or names."
            noBorder
            right={
              <Switch
                value={isUsageAllowed}
                onValueChange={setIsUsageAllowed}
                trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
                thumbColor={isUsageAllowed ? colors.accentText : colors.muted}
              />
            }
          />
        </View>
        <GroupTitle label="Always on: error reports" />
        <Text style={[styles.note, { color: colors.muted }]}>
          When the app breaks, it sends the kind of error, where it happened, the app version and your phone model,
          language and time zone, and the kind of request when Brightspace refuses one. Nothing from your courses. There
          is no switch, because a broken app cannot ask first.
        </Text>
        <View style={styles.button}>
          <PrimaryButton label="Continue" onPress={() => setAnalyticsConsent(isUsageAllowed)} />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 56, paddingBottom: 24 },
  heading: { fontSize: textSizes.title, fontWeight: '700', paddingHorizontal: 16 },
  body: { fontSize: textSizes.large, lineHeight: 24, padding: 16 },
  switchRow: { marginTop: 8 },
  note: { fontSize: textSizes.medium, lineHeight: 21, paddingHorizontal: 16, paddingBottom: 8 },
  button: { padding: 16 },
});
