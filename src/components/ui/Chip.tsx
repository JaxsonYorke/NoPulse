import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from './Text';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';

type ChipProps = { label: string; selected: boolean; onPress: () => void; dotColour?: string };

// A filter pill, 28 px tall. A dot in a course colour can come first.
export function Chip({ label, selected, onPress, dotColour }: ChipProps) {
  const { colors } = useTheme();
  const feedbackRef = useFeedbackTarget('A filter chip');
  return (
    <Pressable
      ref={feedbackRef}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: selected ? colors.accent : colors.line,
          backgroundColor: selected ? colors.accent : colors.surface,
        },
      ]}
    >
      {dotColour ? <View style={[styles.dot, { backgroundColor: dotColour }]} /> : null}
      <Text style={{ fontSize: textSizes.small, color: selected ? colors.accentText : colors.text }}>{label}</Text>
    </Pressable>
  );
}

type ChipBarProps = { children: ReactNode; trailing?: ReactNode };

// The row of chips under the top bar. It scrolls sideways. `trailing` stays at the right end (a ⋯ button, for example).
export function ChipBar({ children, trailing }: ChipBarProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.scroll}
      >
        {children}
      </ScrollView>
      {trailing ? <View style={styles.trailing}>{trailing}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  scroll: { flex: 1 },
  chips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 16,
    paddingRight: 8,
    paddingTop: 6,
    paddingBottom: 8,
  },
  trailing: { flexDirection: 'row', alignItems: 'center', paddingRight: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    minHeight: 28,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
