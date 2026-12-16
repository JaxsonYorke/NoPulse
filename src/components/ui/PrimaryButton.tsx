import { Pressable, StyleSheet } from 'react-native';
import Text from './Text';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';

type PrimaryButtonProps = { label: string; onPress: () => void; danger?: boolean };

// The gold pill button. `danger` is the outlined red one used for sign out.
export default function PrimaryButton({ label, onPress, danger = false }: PrimaryButtonProps) {
  const { colors } = useTheme();
  const feedbackRef = useFeedbackTarget(`The ${label} button`);
  return (
    <Pressable
      ref={feedbackRef}
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.button,
        danger ? { borderWidth: 1, borderColor: colors.danger } : { backgroundColor: colors.accent },
      ]}
    >
      <Text style={{ color: danger ? colors.danger : colors.accentText, fontWeight: '600', fontSize: 14 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 999,
    paddingHorizontal: 22,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
