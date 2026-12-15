import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Text from '../components/ui/Text';

import GroupTitle from '../components/ui/GroupTitle';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import TopBar from '../components/layout/TopBar';
import {
  accentHues,
  LineSpacingChoice,
  TabLabelChoice,
  TextSizeChoice,
  useAccentChoice,
  useBoldTextChoice,
  useFollowPhoneFontChoice,
  useLineSpacingChoice,
  useHighContrastChoice,
  usePureBlackChoice,
  useTabLabelsChoice,
  useTextSizeChoice,
} from '../hooks/useAppearanceChoices';
import { useTheme } from '../hooks/useTheme';
import { ThemeChoice, useThemeChoice } from '../hooks/useThemeChoice';
import { textSizes } from '../utils/theme';

const themeChoices: { label: ThemeChoice; description: string }[] = [
  { label: 'System', description: "Follows your phone's light or dark setting" },
  { label: 'Light', description: '' },
  { label: 'Dark', description: 'Soft charcoal, not black' },
];

// Pushed from Profile. The choice is saved on the phone and applied at once (see useApplyThemeChoice).
export default function AppearanceScreen() {
  const { colors } = useTheme();
  const { value: selectedTheme, setValue: setSelectedTheme } = useThemeChoice();
  const { value: accent, setValue: setAccent } = useAccentChoice();
  const { value: highContrast, setValue: setHighContrast } = useHighContrastChoice();
  const { value: textSize, setValue: setTextSize } = useTextSizeChoice();
  const { value: tabLabels, setValue: setTabLabels } = useTabLabelsChoice();
  const { value: pureBlack, setValue: setPureBlack } = usePureBlackChoice();
  const { value: boldText, setValue: setBoldText } = useBoldTextChoice();
  const { value: followPhoneFont, setValue: setFollowPhoneFont } = useFollowPhoneFontChoice();
  const { value: lineSpacing, setValue: setLineSpacing } = useLineSpacingChoice();

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Appearance" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        <GroupTitle label="Theme" />
        {themeChoices.map((choice) => (
          <SettingsRow
            key={choice.label}
            label={choice.label}
            subLabel={choice.description || undefined}
            isSelected={selectedTheme === choice.label}
            onPress={() => void setSelectedTheme(choice.label)}
          />
        ))}
        <SettingsRow
          label="Pure black in dark mode"
          subLabel="Saves battery on OLED screens. Off is the softer charcoal."
          right={
            <Switch
              value={pureBlack === 'on'}
              onValueChange={(value) => void setPureBlack(value ? 'on' : 'off')}
              trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
              thumbColor={pureBlack === 'on' ? colors.accentText : colors.muted}
            />
          }
        />
        <GroupTitle label="Colours" />
        <View style={styles.swatches}>
          {accentHues.map((hue) => (
            <Pressable
              key={hue}
              accessibilityRole="button"
              accessibilityLabel="Accent colour"
              accessibilityState={{ selected: accent === hue }}
              onPress={() => void setAccent(hue)}
              style={[
                styles.swatch,
                { backgroundColor: `hsl(${hue} 62% 42%)`, borderColor: accent === hue ? colors.text : 'transparent' },
              ]}
            />
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={() => void setAccent('auto')}
            style={[styles.automatic, { backgroundColor: accent === 'auto' ? colors.accent : colors.surfaceRaised }]}
          >
            <Text style={{ color: accent === 'auto' ? colors.accentText : colors.text, fontSize: textSizes.medium }}>
              Automatic
            </Text>
          </Pressable>
        </View>
        <SettingsRow
          label="High contrast"
          subLabel="Stronger text and borders"
          right={
            <Switch
              value={highContrast === 'on'}
              onValueChange={(value) => void setHighContrast(value ? 'on' : 'off')}
              trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
              thumbColor={highContrast === 'on' ? colors.accentText : colors.muted}
            />
          }
        />
        <GroupTitle label="Labels under the bottom tabs" />
        {(
          [
            ['always', 'Always'],
            ['selected', 'Selected only'],
            ['never', 'Never'],
          ] as [TabLabelChoice, string][]
        ).map(([value, label]) => (
          <SettingsRow
            key={value}
            label={label}
            isSelected={tabLabels === value}
            onPress={() => void setTabLabels(value)}
          />
        ))}
        <GroupTitle label="Text size" />
        {(
          [
            ['small', 'Small'],
            ['default', 'Default'],
            ['large', 'Large'],
            ['xlarge', 'Extra large'],
            ['huge', 'Huge'],
          ] as [TextSizeChoice, string][]
        ).map(([value, label]) => (
          <SettingsRow
            key={value}
            label={label}
            isSelected={textSize === value}
            onPress={() => void setTextSize(value)}
          />
        ))}
        <SettingsRow
          label="Also follow my phone's font size"
          subLabel="Both multiply together"
          right={
            <Switch
              value={followPhoneFont === 'on'}
              onValueChange={(value) => void setFollowPhoneFont(value ? 'on' : 'off')}
              trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
              thumbColor={followPhoneFont === 'on' ? colors.accentText : colors.muted}
            />
          }
        />
        <SettingsRow
          label="Bold text"
          right={
            <Switch
              value={boldText === 'on'}
              onValueChange={(value) => void setBoldText(value ? 'on' : 'off')}
              trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
              thumbColor={boldText === 'on' ? colors.accentText : colors.muted}
            />
          }
        />
        <GroupTitle label="Line spacing" />
        {(
          [
            ['normal', 'Normal'],
            ['tight', 'Tight'],
            ['relaxed', 'Relaxed'],
          ] as [LineSpacingChoice, string][]
        ).map(([value, label]) => (
          <SettingsRow
            key={value}
            label={label}
            isSelected={lineSpacing === value}
            onPress={() => void setLineSpacing(value)}
          />
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  swatches: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: 16 },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 3 },
  automatic: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  note: { paddingHorizontal: 16, paddingTop: 8, fontSize: textSizes.small },
});
