import { Pressable, StyleSheet, View } from 'react-native';
import Text from './Text';

import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';
import Icon from './Icon';

type GroupTitleProps = {
  label: string;
  // Giving this makes the heading a button that folds its group. `isCollapsed` picks the icon.
  onPress?: () => void;
  isCollapsed?: boolean;
};

// A small uppercase heading above a group of rows ("TODAY · 7").
export default function GroupTitle({ label, onPress, isCollapsed = false }: GroupTitleProps) {
  const { colors } = useTheme();
  const text = <Text style={[styles.text, { color: colors.muted }]}>{label.toUpperCase()}</Text>;
  if (!onPress) {
    return <View style={styles.container}>{text}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: !isCollapsed }}
      onPress={onPress}
      style={styles.container}
    >
      {text}
      <Icon name={isCollapsed ? 'forward' : 'close'} size={16} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    paddingBottom: 6,
    paddingHorizontal: 16,
  },
  text: { fontSize: textSizes.small, fontWeight: '700', letterSpacing: 0.6 },
});
