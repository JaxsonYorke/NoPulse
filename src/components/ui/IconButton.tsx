import { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';
import Icon, { IconName } from './Icon';

type IconButtonProps = {
  label: string;
  onPress: () => void;
  // Either an icon name, or any content (the profile picture, the bell with its badge).
  icon?: IconName;
  size?: number;
  color?: string;
  children?: ReactNode;
};

// A 48 px round button, the Android touch target size.
export default function IconButton({ label, onPress, icon, size = 22, color, children }: IconButtonProps) {
  const { colors } = useTheme();
  const feedbackRef = useFeedbackTarget(`The ${label} button`);
  return (
    <Pressable
      ref={feedbackRef}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: colors.line, borderless: true, radius: 24 }}
      style={styles.button}
    >
      {icon ? <Icon name={icon} size={size} color={color ?? colors.text} /> : children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
