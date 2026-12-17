import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import SettingsRow from '../components/rows/SettingsRow';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';
import packageJson from '../../package.json';

// Packages that are only used to test the app, so they are not in what ships.
const testOnly = ['@types/jest', 'jest', 'jest-expo'];

const packages = Object.entries(packageJson.dependencies)
  .filter(([name]) => !testOnly.includes(name))
  .sort(([a], [b]) => a.localeCompare(b));

// Pushed from About. The libraries the app is built with. The full list, with each one's own licence text, is on npm and in
// the project's repository; this page names the direct ones.
export default function LicensesScreen() {
  const { colors } = useTheme();
  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Open source licenses" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 21 }}>
            NoPulse is built with these open source packages. Each keeps its own licence, which you can read on its npm
            page.
          </Text>
        </View>
        {packages.map(([name, version]) => (
          <SettingsRow
            key={name}
            label={name}
            value={version.replace(/^[~^]/, '')}
            onPress={() => void Linking.openURL(`https://www.npmjs.com/package/${name}`)}
          />
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { margin: 16, padding: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1 },
});
