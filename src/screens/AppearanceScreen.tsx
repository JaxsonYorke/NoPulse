import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import GroupTitle from '../components/ui/GroupTitle';
import ScreenContainer from '../components/layout/ScreenContainer';
import SettingsRow from '../components/rows/SettingsRow';
import TopBar from '../components/layout/TopBar';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

const themeChoices = [
  { label: 'System', description: "Follows your phone's light or dark setting" },
  { label: 'Light', description: '' },
  { label: 'Dark', description: 'Soft charcoal, not black' },
];

// Pushed from Profile. The choice only marks the row for now. The theme still follows the phone (see useTheme).
export default function AppearanceScreen() {
  const { colors } = useTheme();
  const [selectedTheme, setSelectedTheme] = useState('System');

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
            onPress={() => setSelectedTheme(choice.label)}
          />
        ))}
        <Text style={[styles.note, { color: colors.muted }]}>
          Text size follows the font size you set in your phone&apos;s settings.
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: 16, paddingTop: 8, fontSize: textSizes.small },
});
