import { Pressable, StyleSheet, View } from 'react-native';
import Text from './Text';

import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';

type SegmentedControlProps<Value extends string> = {
  options: { value: Value; label: string }[];
  selected: Value;
  onChange: (value: Value) => void;
  // Stretch to the full width with equal segments (the "What do I need?" picker).
  isFull?: boolean;
};

// The List / Timeline / Calendar switch.
export default function SegmentedControl<Value extends string>({
  options,
  selected,
  onChange,
  isFull = false,
}: SegmentedControlProps<Value>) {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { borderColor: colors.line, backgroundColor: colors.surface }]}>
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, isFull && styles.full, isSelected && { backgroundColor: colors.accent }]}
          >
            <Text
              style={{
                fontSize: textSizes.small,
                color: isSelected ? colors.accentText : colors.text,
                fontWeight: isSelected ? '700' : '400',
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, overflow: 'hidden' },
  full: { flex: 1, alignItems: 'center' },
  segment: { paddingHorizontal: 12, paddingVertical: 5 },
});
