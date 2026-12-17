import { StyleSheet, View } from 'react-native';
import Text from './Text';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';
import Icon, { IconName } from './Icon';

type PillProps = {
  label: string;
  // due: orange, new: gold ink, ok: green. Anything else is grey.
  tone?: 'due' | 'new' | 'ok' | 'plain';
  icon?: IconName;
};

// The small rounded tag ("2 due soon", "Submitted Nov 21").
export default function Pill({ label, tone = 'plain', icon }: PillProps) {
  const { colors } = useTheme();
  const feedbackRef = useFeedbackTarget('A tag');
  const colour =
    tone === 'due' ? colors.due : tone === 'new' ? colors.accentInk : tone === 'ok' ? colors.grade : colors.muted;
  return (
    <View ref={feedbackRef} style={[styles.pill, { backgroundColor: colors.surfaceRaised }]}>
      {icon ? <Icon name={icon} size={12} color={colour} /> : null}
      <Text style={{ color: colour, fontSize: 11, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
});
