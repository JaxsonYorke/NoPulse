import { StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

// Shown under the top bar of every screen that still reads fake data, so nobody mistakes it for real courses or grades.
// Remove it from a screen when that screen's data hook goes real (see src/utils/fakeData.ts).
export default function FakeDataBanner({ what = 'THIS SCREEN' }: { what?: string }) {
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <Text style={styles.text}>⚠ FAKE DATA · {what} IS NOT REAL ⚠</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { backgroundColor: '#d50000', paddingVertical: 6, alignItems: 'center' },
  text: { color: '#ffffff', fontWeight: '800', fontSize: 12, letterSpacing: 0.5 },
});
