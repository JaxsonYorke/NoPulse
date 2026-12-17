import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { DueItem, DueItemType } from '../../types/dueItem';
import { courseColour, textSizes } from '../../utils/theme';
import Icon, { IconName } from '../ui/Icon';
import IconButton from '../ui/IconButton';
import { MenuItem } from '../overlays/Menu';
import LongPressMenu from '../overlays/LongPressMenu';
import Pill from '../ui/Pill';
import RowExtras from './RowExtras';

const typeLabels: Record<DueItemType, string> = {
  assignment: 'Assignment',
  quiz: 'Quiz',
  discussion: 'Discussion',
  checklist: 'Checklist',
  event: 'Event',
  reminder: 'Reminder',
};
const typeIcons: Record<DueItemType, IconName> = {
  assignment: 'assignment',
  quiz: 'quiz',
  discussion: 'forum',
  checklist: 'check',
  event: 'clock',
  reminder: 'clock',
};

type DueItemRowProps = {
  item: DueItem;
  courseHue: number;
  // The date it was ticked off, for example "Nov 30". Undefined when not done.
  doneDate?: string;
  note?: string;
  reminder?: string;
  menuItems: MenuItem[];
  onPress: () => void;
  onToggleDone: () => void;
  onPressCourse: () => void;
  onPressMore: () => void;
};

// One thing that is due: a tick, the title, when, the course (colour dot and full code), and the kind of work.
export default function DueItemRow({
  item,
  courseHue,
  doneDate,
  note,
  reminder,
  menuItems,
  onPress,
  onToggleDone,
  onPressCourse,
  onPressMore,
}: DueItemRowProps) {
  const { colors } = useTheme();
  const isDone = doneDate !== undefined;
  const whenColour = item.isOverdue ? colors.danger : item.isSoon ? colors.due : colors.muted;

  return (
    <LongPressMenu feedbackName="A due item row" onPress={onPress} menuItems={menuItems}>
      <View style={[styles.row, { borderBottomColor: colors.line }]}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel="Mark done"
          accessibilityState={{ checked: isDone }}
          onPress={onToggleDone}
          style={styles.check}
        >
          <View
            style={[
              styles.circle,
              {
                borderColor: isDone ? colors.grade : colors.muted,
                backgroundColor: isDone ? colors.grade : 'transparent',
              },
            ]}
          >
            {isDone ? <Icon name="check" size={12} color={colors.accentText} /> : null}
          </View>
        </Pressable>
        <View style={styles.body}>
          <View style={styles.titleLine}>
            <Text
              style={[
                styles.title,
                { color: isDone ? colors.muted : colors.text },
                isDone && { textDecorationLine: 'line-through' },
              ]}
            >
              {item.title}
            </Text>
            <Text
              style={[styles.when, { color: whenColour, fontWeight: item.isOverdue || item.isSoon ? '700' : '400' }]}
            >
              {item.dueLabel}
            </Text>
          </View>
          <View style={styles.meta}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change course colour"
              onPress={onPressCourse}
              style={styles.course}
            >
              <View style={[styles.dot, { backgroundColor: courseColour(courseHue, 45) }]} />
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{item.course.code}</Text>
            </Pressable>
            <View style={styles.type}>
              <Icon name={typeIcons[item.type]} size={14} color={colors.muted} />
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{typeLabels[item.type]}</Text>
            </View>
            {item.submittedDate ? <Pill tone="ok" icon="check" label={`Submitted ${item.submittedDate}`} /> : null}
            {isDone ? <Pill tone="ok" icon="check" label={`Done ${doneDate}`} /> : null}
          </View>
          <RowExtras note={note} reminder={reminder} />
        </View>
        <IconButton label="More" icon="more" size={20} color={colors.muted} onPress={onPressMore} />
      </View>
    </LongPressMenu>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderBottomWidth: 1,
  },
  check: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, minWidth: 0, paddingTop: 10, paddingBottom: 8 },
  titleLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  title: { flex: 1, fontSize: textSizes.large, lineHeight: 21 },
  when: { fontSize: textSizes.small, paddingTop: 3 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4, marginTop: 4 },
  course: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  type: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
