import { Pressable, StyleSheet } from 'react-native';
import Text from './Text';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';

type TextButtonProps = { label: string; onPress: () => void; color?: string; small?: boolean };

export default function TextButton({ label, onPress, color, small = false }: TextButtonProps) {
  const { colors } = useTheme();
  const feedbackRef = useFeedbackTarget(`The ${label} button`);
  return (
    <Pressable
      ref={feedbackRef}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, small && styles.small]}
    >
      <Text
        style={{
          color: color ?? colors.accentInk,
          fontWeight: '600',
          fontSize: small ? textSizes.small : textSizes.medium,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, justifyContent: 'center' },
  small: { paddingHorizontal: 8, paddingVertical: 4 },
});
