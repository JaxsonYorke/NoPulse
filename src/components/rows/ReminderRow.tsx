import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';
import { courseColour, textSizes } from '../../utils/theme';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';

type ReminderRowProps = {
  title: string;
  // The course code and colour, or empty for a reminder that belongs to no course.
  courseCode?: string;
  courseHue?: number;
  // For example "Today, 6:00 PM".
  whenLabel: string;
  isMissed: boolean;
  onFinish: () => void;
  onPressMore: () => void;
};

// One reminder: a circle to finish it, the words, the course and when, and a ⋯ for snooze and delete.
export default function ReminderRow({
  title,
  courseCode,
  courseHue,
  whenLabel,
  isMissed,
  onFinish,
  onPressMore,
}: ReminderRowProps) {
  const { colors } = useTheme();
  const feedbackRef = useFeedbackTarget('A reminder row');
  return (
    <View ref={feedbackRef} style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
      <Pressable accessibilityRole="checkbox" accessibilityLabel="Done" onPress={onFinish} style={styles.checkArea}>
        <View style={[styles.circle, { borderColor: isMissed ? colors.danger : colors.muted }]} />
      </Pressable>
      <View style={styles.body}>
        <Text style={{ color: colors.text, fontSize: textSizes.large }}>{title}</Text>
        <View style={styles.meta}>
          {courseCode ? (
            <View style={styles.metaItem}>
              <View style={[styles.dot, { backgroundColor: courseColour(courseHue ?? 0, 45) }]} />
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{courseCode}</Text>
            </View>
          ) : null}
          <View style={styles.metaItem}>
            <Icon name="clock" size={13} color={isMissed ? colors.danger : colors.muted} />
            <Text style={{ color: isMissed ? colors.danger : colors.muted, fontSize: textSizes.small }}>
              {whenLabel}
            </Text>
          </View>
        </View>
      </View>
      <IconButton label="More" icon="more" size={20} color={colors.muted} onPress={onPressMore} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 4, paddingRight: 8, borderBottomWidth: 1 },
  checkArea: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 22, height: 22, borderRadius: 11, borderWidth: 2 },
  body: { flex: 1, paddingVertical: 10 },
  meta: { flexDirection: 'row', gap: 12, marginTop: 4, flexWrap: 'wrap' },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 9, height: 9, borderRadius: 5 },
});
