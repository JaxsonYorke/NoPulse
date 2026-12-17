import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Image, ScrollView, Share, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Text from '../components/ui/Text';

import { getNotificationPermission, requestNotificationPermission } from '../api/localNotifications';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import { Chip } from '../components/ui/Chip';
import GroupTitle from '../components/ui/GroupTitle';
import PrimaryButton from '../components/ui/PrimaryButton';
import TextButton from '../components/ui/TextButton';
import { createBackupText } from '../db/backup';
import { readNotificationSettings, writeNotificationSettings } from '../db/notificationSettings';
import { hasAnalyticsConsent, setAnalyticsConsent } from '../hooks/useAnalyticsConsent';
import { useSavedSetting } from '../hooks/useSavedSetting';
import { themeChoices, useThemeChoice } from '../hooks/useThemeChoice';
import { useTheme } from '../hooks/useTheme';
import { NotificationKind } from '../utils/notificationKinds';
import { defaultNotificationSettings, NotificationSettings } from '../utils/notificationSettings';
import { textSizes } from '../utils/theme';

// Shown once, after a person signs in for the first time, until they answer (decision 0033). The design has ten pages; these
// are the ones whose settings exist in the app: Welcome, Theme, Layout, Alerts, Helping improve NoPulse, Backup and All set.
// Not here because the setting does not exist yet: accent colours, text size, fonts, list styles, tab labels, content view,
// Downloads, Privacy switches. Every choice is saved as it is made, the same way the real settings pages save it. Finishing
// saves the usage-counts answer, yes or no, and that is what makes the navigator move on to the app.
const steps = ['welcome', 'theme', 'layout', 'alerts', 'improve', 'backup', 'done'] as const;

const kinds: { key: NotificationKind; label: string }[] = [
  { key: 'due', label: 'Things due soon' },
  { key: 'grade', label: 'New grades' },
  { key: 'announcement', label: 'New announcements' },
];

const settingsKey = ['notificationSettings'];

// `onFinished` is set when the person opens this again from Profile: the screen then closes itself, since the app is already open.
export default function OnboardingScreen({ onFinished }: { onFinished?: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [stepIndex, setStepIndex] = useState(0);
  const [isUsageAllowed, setIsUsageAllowed] = useState(hasAnalyticsConsent);
  const { value: theme, setValue: setTheme } = useThemeChoice();
  const { value: layout, setValue: setLayout } = useSavedSetting<'cards' | 'compact'>('coursesLayout', 'cards', [
    'cards',
    'compact',
  ]);
  const settingsQuery = useQuery({ queryKey: settingsKey, queryFn: readNotificationSettings, staleTime: Infinity });
  const settings = settingsQuery.data ?? defaultNotificationSettings;
  const [message, setMessage] = useState('');

  function finish() {
    setAnalyticsConsent(isUsageAllowed);
    onFinished?.();
  }

  const step = steps[stepIndex];
  const isLast = stepIndex === steps.length - 1;

  async function saveSettings(next: NotificationSettings) {
    queryClient.setQueryData(settingsKey, next);
    await writeNotificationSettings(next);
  }

  async function allowNotifications() {
    const current = await getNotificationPermission();
    const result = current === 'granted' ? current : await requestNotificationPermission();
    setMessage(result === 'granted' ? 'Notifications are on.' : 'Notifications are off. You can turn them on later.');
  }

  async function backUpNow() {
    try {
      await Share.share({ message: await createBackupText(), title: 'NoPulse backup' });
    } catch {
      setMessage('Could not make the backup.');
    }
  }

  function toggle(label: string, sub: string | undefined, value: boolean, onChange: (next: boolean) => void) {
    return (
      <SettingsRow
        key={label}
        label={label}
        subLabel={sub}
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

  function heading(title: string, body: string) {
    return (
      <>
        <Text style={[styles.heading, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.body, { color: colors.text }]}>{body}</Text>
      </>
    );
  }

  function renderStep() {
    if (step === 'welcome') {
      return (
        <>
          <View style={styles.hero}>
            <Image source={require('../../assets/icon.png')} style={styles.icon} />
          </View>
          {heading(
            "Let's set NoPulse up",
            'A few quick choices, so the app looks and works the way you like. You can change any of it later in Profile.',
          )}
        </>
      );
    }
    if (step === 'theme') {
      return (
        <>
          {heading('Theme', 'Light, dark, or follow your phone.')}
          <View style={styles.chips}>
            {themeChoices.map((choice) => (
              <Chip key={choice} label={choice} selected={theme === choice} onPress={() => void setTheme(choice)} />
            ))}
          </View>
        </>
      );
    }
    if (step === 'layout') {
      return (
        <>
          {heading('Your layout', 'How your courses are shown.')}
          <View style={styles.chips}>
            <Chip label="Cards" selected={layout === 'cards'} onPress={() => void setLayout('cards')} />
            <Chip label="Compact list" selected={layout === 'compact'} onPress={() => void setLayout('compact')} />
          </View>
        </>
      );
    }
    if (step === 'alerts') {
      return (
        <>
          {heading('Alerts', 'What may ring on your phone. You decide, and they stay on this phone.')}
          {kinds.map((kind) =>
            toggle(
              kind.label,
              undefined,
              !settings.isOff[kind.key],
              (value) => void saveSettings({ ...settings, isOff: { ...settings.isOff, [kind.key]: !value } }),
            ),
          )}
          <View style={styles.button}>
            <PrimaryButton label="Allow notifications on this phone" onPress={() => void allowNotifications()} />
            <Text style={[styles.note, { color: colors.muted }]}>
              Android asks for permission once. You can say no and still use everything else.
            </Text>
          </View>
        </>
      );
    }
    if (step === 'improve') {
      return (
        <>
          {heading(
            'Helping improve NoPulse',
            'Share which screens and features you use? Off until you turn it on. Change it any time in Profile, About, Privacy.',
          )}
          {toggle(
            'Share how I use the app',
            'Which screens and features you use, under a random number made on your phone. Never your courses, grades or names.',
            isUsageAllowed,
            setIsUsageAllowed,
          )}
          <GroupTitle label="Always on: error reports" />
          <Text style={[styles.note, { color: colors.muted }]}>
            When the app breaks, it sends the kind of error, where it happened, the app version and your phone model,
            language and time zone, and the kind of request when Brightspace refuses one. Nothing from your courses.
            There is no switch, because a broken app cannot ask first.
          </Text>
        </>
      );
    }
    if (step === 'backup') {
      return (
        <>
          {heading(
            'Keep your things safe',
            'Your notes, reminders, colours and layouts live only on this phone. If the phone is lost or reset, they are gone, unless you keep a copy.',
          )}
          <View style={styles.button}>
            <PrimaryButton label="Back up now" onPress={() => void backUpNow()} />
            <Text style={[styles.note, { color: colors.muted }]}>
              You choose where the backup goes. Nothing is sent to anyone. Restore and delete are in Profile, Your data.
            </Text>
          </View>
        </>
      );
    }
    return (
      <>
        {heading("You're all set", 'Here is what you chose. All of it can be changed in Profile.')}
        <SettingsRow label="Theme" value={theme} />
        <SettingsRow label="Courses" value={layout === 'cards' ? 'Cards' : 'Compact list'} />
        <SettingsRow label="Usage counts" value={isUsageAllowed ? 'Shared' : 'Not shared'} />
      </>
    );
  }

  return (
    <ScreenContainer>
      <View style={[styles.top, { paddingTop: Math.max(insets.top, 24) + 8 }]}>
        <View style={styles.dots}>
          {steps.map((name, index) => (
            <View
              key={name}
              style={[
                styles.dot,
                {
                  backgroundColor: index === stepIndex ? colors.accent : index < stepIndex ? colors.muted : colors.line,
                },
              ]}
            />
          ))}
        </View>
        {isLast ? null : <TextButton small label="Skip setup" onPress={finish} />}
      </View>
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        {renderStep()}
        {message ? <Text style={[styles.note, { color: colors.text }]}>{message}</Text> : null}
      </ScrollView>
      <View
        style={[
          styles.foot,
          // The phone's own buttons (or gesture bar) are drawn over the app, so the Start button needs room above them.
          { backgroundColor: colors.surface, borderTopColor: colors.line, paddingBottom: 12 + insets.bottom },
        ]}
      >
        {stepIndex === 0 ? (
          <View style={styles.footSide} />
        ) : (
          <TextButton label="Back" onPress={() => setStepIndex(stepIndex - 1)} />
        )}
        <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
          {stepIndex + 1} of {steps.length}
        </Text>
        <PrimaryButton
          label={stepIndex === 0 ? 'Start' : isLast ? 'Open NoPulse' : 'Next'}
          onPress={() => (isLast ? finish() : setStepIndex(stepIndex + 1))}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  content: { paddingTop: 16, paddingBottom: 24, flexGrow: 1 },
  hero: { alignItems: 'center', paddingBottom: 16 },
  icon: { width: 96, height: 96, borderRadius: 21 },
  heading: { fontSize: textSizes.title, fontWeight: '700', paddingHorizontal: 16 },
  body: { fontSize: textSizes.large, lineHeight: 24, padding: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  note: { fontSize: textSizes.medium, lineHeight: 21, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8 },
  button: { padding: 16 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderTopWidth: 1 },
  footSide: { width: 64 },
});
