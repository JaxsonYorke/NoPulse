import { StyleSheet, View } from 'react-native';
import Text from './Text';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';

type AvatarProps = { initials: string; size?: number };

// The profile picture comes from Brightspace (untested), so until then it is the initials on the accent colour.
export default function Avatar({ initials, size = 34 }: AvatarProps) {
  const { colors } = useTheme();
  const feedbackRef = useFeedbackTarget('The profile picture');
  return (
    <View
      ref={feedbackRef}
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.accent }]}
    >
      <Text style={{ color: colors.accentText, fontWeight: '700', fontSize: size > 50 ? 30 : 13 }}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
});
