import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { courseColour, radius, textSizes } from '../../utils/theme';
import Icon from '../ui/Icon';
import LongPressMenu from '../overlays/LongPressMenu';
import { MenuItem } from '../overlays/Menu';
import Pill from '../ui/Pill';

type CourseCardProps = {
  course: Course;
  hue: number;
  menuItems: MenuItem[];
  onPress: () => void;
  onPressColour: () => void;
};

// The "Cards" layout: a coloured banner with the full course code, then the name, term, and what needs attention.
export default function CourseCard({ course, hue, menuItems, onPress, onPressColour }: CourseCardProps) {
  const { colors } = useTheme();
  return (
    <LongPressMenu
      feedbackName="A course card"
      isCard
      liftedRadius={radius.medium}
      onPress={onPress}
      menuItems={menuItems}
      style={styles.margin}
    >
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <View style={[styles.banner, { backgroundColor: courseColour(hue) }]}>
          <Text style={styles.code}>{course.code}</Text>
          <View style={styles.bannerRight}>
            {course.isPinned ? <Icon name="pin" filled size={16} color="#ffffff" /> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change colour"
              onPress={onPressColour}
              style={styles.colourButton}
            >
              <View style={styles.whiteDot} />
              <Text style={styles.colourText}>Colour</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.body}>
          <Text style={[styles.name, { color: colors.text }]}>{course.name}</Text>
          {/* No empty line when Brightspace's name gives no term, so the card does not keep a blank gap. */}
          {course.term ? (
            <Text style={{ color: colors.muted, fontSize: textSizes.small, marginTop: 2 }}>{course.term}</Text>
          ) : null}
          {course.dueCount || course.unreadCount ? (
            <View style={styles.pills}>
              {course.dueCount ? <Pill tone="due" icon="clock" label={`${course.dueCount} due soon`} /> : null}
              {course.unreadCount ? <Pill tone="new" label={`${course.unreadCount} new`} /> : null}
            </View>
          ) : null}
          {course.nextDue ? (
            <Text style={{ color: colors.muted, fontSize: textSizes.small, marginTop: 10 }}>
              Next: {course.nextDue}
            </Text>
          ) : null}
        </View>
      </View>
    </LongPressMenu>
  );
}

const styles = StyleSheet.create({
  margin: { marginHorizontal: 16, marginVertical: 12 },
  card: { borderWidth: 1, borderRadius: radius.medium, overflow: 'hidden' },
  banner: {
    height: 64,
    paddingHorizontal: 14,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  code: { color: '#ffffff', fontWeight: '700', fontSize: textSizes.small, letterSpacing: 0.5 },
  bannerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  colourButton: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 2 },
  whiteDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#ffffff' },
  colourText: { color: '#ffffff', fontSize: textSizes.small },
  body: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14 },
  name: { fontSize: textSizes.large, fontWeight: '700', lineHeight: 21 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
});
