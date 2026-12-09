import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';

// The surface colour behind the top bar and the chips. Lists draw their own background on top of it.
export default function ScreenContainer({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.container, { backgroundColor: colors.surface }]}>{children}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
