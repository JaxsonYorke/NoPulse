import { StyleSheet, Text, View } from 'react-native';

import { Course } from '../types/course';
import { courseHue } from '../utils/courseHue';

export default function CourseCard({ course }: { course: Course }) {
  return (
    <View style={styles.card}>
      <View style={[styles.banner, { backgroundColor: `hsl(${courseHue(course.id)}, 48%, 38%)` }]}>
        <Text style={styles.code} numberOfLines={1}>
          {course.code}
        </Text>
      </View>
      <Text style={styles.name}>{course.name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#bbbbbb',
    backgroundColor: '#ffffff',
  },
  banner: { paddingHorizontal: 14, paddingVertical: 8 },
  code: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  name: { padding: 14, fontSize: 16, fontWeight: '600', color: '#1d1d1d' },
});
