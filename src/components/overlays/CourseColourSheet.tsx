import { Pressable, StyleSheet, View } from 'react-native';

import { useCourseColours } from '../../hooks/useCourseColours';
import { useTheme } from '../../hooks/useTheme';
import { CourseSummary } from '../../types/course';
import { courseColour, courseColourHues } from '../../utils/theme';
import BottomSheet from './BottomSheet';
import TextButton from '../ui/TextButton';

type CourseColourSheetProps = { course: CourseSummary | null; onClose: () => void };

// Where the owner picks a course's colour. The colour then follows the course on every screen.
export default function CourseColourSheet({ course, onClose }: CourseColourSheetProps) {
  const { colors } = useTheme();
  const { getHue, setHue } = useCourseColours();
  const currentHue = course ? getHue(course) : null;

  function choose(hue: number | null) {
    if (course) {
      setHue(course.id, hue);
    }
    onClose();
  }

  return (
    <BottomSheet visible={course !== null} title={course ? `Colour for ${course.code}` : ''} onClose={onClose}>
      <View style={styles.swatches}>
        {courseColourHues.map((hue) => (
          <Pressable
            key={hue}
            accessibilityLabel={`Colour ${hue}`}
            onPress={() => choose(hue)}
            style={[
              styles.swatch,
              { backgroundColor: courseColour(hue, 40), borderColor: currentHue === hue ? colors.text : 'transparent' },
            ]}
          />
        ))}
        <TextButton label="Automatic" onPress={() => choose(null)} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 3 },
});
