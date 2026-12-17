import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { courseColour, textSizes } from '../../utils/theme';
import Icon from '../ui/Icon';
import LongPressMenu from '../overlays/LongPressMenu';
import { MenuItem } from '../overlays/Menu';
import Pill from '../ui/Pill';

type CourseRowProps = {
  course: Course;
  hue: number;
  menuItems: MenuItem[];
  onPress: () => void;
  onPressColour: () => void;
};

// The "Compact list" layout: the coloured tile (tap it to change the colour), the name, the code and term.
export default function CourseRow({ course, hue, menuItems, onPress, onPressColour }: CourseRowProps) {
  const { colors } = useTheme();
  return (
    <LongPressMenu feedbackName="A course row" onPress={onPress} menuItems={menuItems}>
      <View style={[styles.row, { borderBottomColor: colors.line }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change colour"
          onPress={onPressColour}
          style={[styles.tile, { backgroundColor: courseColour(hue) }]}
        >
          <Text style={styles.tileText}>{course.prefix}</Text>
        </Pressable>
        <View style={styles.main}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>
            {course.name}
          </Text>
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: textSizes.small }}>
            {[course.code, course.term].filter(Boolean).join(' · ')}
          </Text>
          {course.nextDue ? (
            <Text numberOfLines={1} style={{ color: colors.muted, fontSize: textSizes.small }}>
              Next: {course.nextDue}
            </Text>
          ) : null}
        </View>
        <View style={styles.badges}>
          {course.isPinned ? <Icon name="pin" filled size={16} color={colors.accentInk} /> : null}
          {course.dueCount ? <Pill tone="due" icon="clock" label={`${course.dueCount} due soon`} /> : null}
          {course.unreadCount ? <Pill tone="new" label={`${course.unreadCount} new`} /> : null}
        </View>
      </View>
    </LongPressMenu>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  tile: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  main: { flex: 1, minWidth: 0, gap: 2 },
  name: { fontSize: textSizes.large, fontWeight: '600' },
  badges: { alignItems: 'flex-end', gap: 4 },
});
