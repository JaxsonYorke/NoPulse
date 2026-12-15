import { StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';
import Icon from '../ui/Icon';

// The personal note and the reminder, shown under a row.
export default function RowExtras({ note, reminder }: { note?: string; reminder?: string }) {
  const { colors } = useTheme();
  return (
    <>
      {note ? (
        <View style={styles.line}>
          <Icon name="assignment" size={13} color={colors.muted} />
          <Text style={[styles.text, { color: colors.muted }]}>{note}</Text>
        </View>
      ) : null}
      {reminder ? (
        <View style={styles.line}>
          <Icon name="clock" size={13} color={colors.accentInk} />
          <Text style={[styles.text, { color: colors.accentInk, fontWeight: '600' }]}>Reminder: {reminder}</Text>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginTop: 4 },
  text: { flex: 1, fontSize: textSizes.small },
});
