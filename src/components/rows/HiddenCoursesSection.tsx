import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { courseColour, textSizes } from '../../utils/theme';
import Icon from '../ui/Icon';
import TextButton from '../ui/TextButton';

type HiddenCoursesSectionProps = {
  courses: Course[];
  hueFor: (course: Course) => number;
  isOpen: boolean;
  onToggle: () => void;
  onUnhide: (course: Course) => void;
};

// The folded "Hidden" list at the bottom of Courses. Each course has an Unhide button.
export default function HiddenCoursesSection({
  courses,
  hueFor,
  isOpen,
  onToggle,
  onUnhide,
}: HiddenCoursesSectionProps) {
  const { colors } = useTheme();
  if (courses.length === 0) {
    return null;
  }
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        onPress={onToggle}
        style={styles.head}
      >
        <Text style={[styles.headText, { color: colors.muted }]}>HIDDEN · {courses.length}</Text>
        <Icon name={isOpen ? 'close' : 'forward'} size={16} color={colors.muted} />
      </Pressable>
      {isOpen
        ? courses.map((course) => (
            <View key={course.id} style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              <View style={[styles.dot, { backgroundColor: courseColour(hueFor(course)) }]} />
              <Text numberOfLines={1} style={{ flex: 1, color: colors.text, fontSize: textSizes.medium }}>
                <Text style={{ fontWeight: '700' }}>{course.code}</Text> {course.name}
              </Text>
              <TextButton label="Unhide" onPress={() => onUnhide(course)} />
            </View>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 18,
    paddingBottom: 8,
    paddingHorizontal: 16,
  },
  headText: { fontSize: textSizes.small, fontWeight: '700', letterSpacing: 0.6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    opacity: 0.8,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
