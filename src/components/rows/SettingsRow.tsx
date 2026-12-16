import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';
import Icon, { IconName } from '../ui/Icon';

type SettingsRowProps = {
  label: string;
  subLabel?: string;
  icon?: IconName;
  // Muted text before the arrow, for example "3 on".
  value?: string;
  // Shows an arrow at the right, for a row that opens another page.
  showArrow?: boolean;
  // Shows a tick at the right, for the chosen row in a list of choices.
  isSelected?: boolean;
  // A switch or an icon at the right. Replaces the value and arrow.
  right?: ReactNode;
  isDimmed?: boolean;
  noBorder?: boolean;
  onPress?: () => void;
};

// The 52 px row used by Profile, the settings pages and the sheets.
export default function SettingsRow({
  label,
  subLabel,
  icon,
  value,
  showArrow,
  isSelected,
  right,
  isDimmed,
  noBorder,
  onPress,
}: SettingsRowProps) {
  const { colors } = useTheme();
  const feedbackRef = useFeedbackTarget(`The "${label}" row`);
  return (
    <Pressable
      ref={feedbackRef}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: pressed ? colors.surfaceRaised : colors.surface,
          borderBottomColor: colors.line,
          borderBottomWidth: noBorder ? 0 : 1,
        },
        isDimmed && { opacity: 0.5 },
      ]}
    >
      {icon ? <Icon name={icon} size={22} color={colors.muted} /> : null}
      <View style={styles.labels}>
        <Text style={{ color: colors.text, fontSize: textSizes.large }}>{label}</Text>
        {subLabel ? (
          <Text style={{ color: colors.muted, fontSize: textSizes.small, marginTop: 2 }}>{subLabel}</Text>
        ) : null}
      </View>
      {right ?? (
        <>
          {value ? <Text style={{ color: colors.muted, fontSize: textSizes.medium }}>{value}</Text> : null}
          {isSelected ? <Icon name="check" size={20} color={colors.accentInk} /> : null}
          {showArrow ? <Icon name="forward" size={18} color={colors.muted} /> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
  },
  labels: { flex: 1 },
});
