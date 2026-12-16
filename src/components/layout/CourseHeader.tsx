import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { brightspaceBaseUrl } from '../../api/brightspaceConfig';
import { useCourseContent } from '../../hooks/useCourseContent';
import { useSyllabusChoice } from '../../hooks/useSyllabusChoice';
import { useFeedbackMode } from '../../feedback/FeedbackMode';
import { topicScreenFor } from '../../utils/topicScreenFor';
import { getInstructors } from '../../repository/instructorRepository';
import { Course } from '../../types/course';
import { listCourseFiles } from '../../utils/listCourseFiles';
import { courseColour, textSizes } from '../../utils/theme';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';
import Text from '../ui/Text';

type CourseHeaderProps = {
  course: Course;
  hue: number;
  // The short header used on every tab except Overview (design: .course-head.compact): back, code and name, ⋯.
  isCompact: boolean;
  onPressMore: () => void;
};

// The coloured top of a Course page (design: CourseScreen). There is no separate top bar: the back arrow and the ⋯ sit on the
// course colour above the code, the name, the term and instructors, and the syllabus button.
export default function CourseHeader({ course, hue, isCompact, onPressMore }: CourseHeaderProps) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { modules } = useCourseContent(course);
  const instructorsQuery = useQuery({
    queryKey: ['instructors', course.id],
    queryFn: () => getInstructors(course.id),
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
  const instructors = (instructorsQuery.data?.data ?? []).slice(0, 2).join(', ');
  // The file the person chose for this course, else a file whose name looks like a syllabus or course outline.
  const { chosenUrl } = useSyllabusChoice(course.id);
  const syllabus = useMemo(() => {
    const files = listCourseFiles(modules);
    return (
      (chosenUrl ? files.find((file) => file.url === chosenUrl) : undefined) ??
      files.find((file) => /syllab|course outline/i.test(file.name))
    );
  }, [modules, chosenUrl]);

  function openSyllabus() {
    if (!syllabus) {
      navigation.navigate('SyllabusPicker', { courseId: course.id });
      return;
    }
    const url = syllabus.url.startsWith('/') ? `${brightspaceBaseUrl}${syllabus.url}` : syllabus.url;
    navigation.navigate(topicScreenFor(url), { url, title: syllabus.name, courseId: course.id });
  }

  // The round feedback button of the design (Design.feedbackBtn), opened as a GitHub issue the person writes themself.
  const feedbackMode = useFeedbackMode();
  const feedbackButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Send feedback"
      onPress={feedbackMode.start}
      style={styles.feedback}
    >
      <Icon name="forum" size={20} color="#ffffff" />
    </Pressable>
  );

  if (isCompact) {
    return (
      <View style={[styles.compact, { backgroundColor: courseColour(hue), paddingTop: insets.top + 2 }]}>
        <IconButton label="Back" icon="back" color="#ffffff" onPress={() => navigation.goBack()} />
        <View style={styles.title}>
          {course.code ? <Text style={styles.code}>{course.code}</Text> : null}
          <Text numberOfLines={1} style={styles.compactName}>
            {course.name}
          </Text>
        </View>
        {feedbackButton}
        <IconButton label="Course options" icon="more" color="#ffffff" onPress={onPressMore} />
      </View>
    );
  }

  return (
    <View style={[styles.head, { backgroundColor: courseColour(hue), paddingTop: insets.top + 6 }]}>
      <View style={styles.top}>
        <IconButton label="Back" icon="back" color="#ffffff" onPress={() => navigation.goBack()} />
        <View style={styles.spacer} />
        {feedbackButton}
        <IconButton label="Course options" icon="more" color="#ffffff" onPress={onPressMore} />
      </View>
      {course.code ? <Text style={styles.code}>{course.code}</Text> : null}
      <Text style={styles.name}>{course.name}</Text>
      {course.term || instructors ? (
        <Text style={styles.sub}>{[course.term, instructors].filter(Boolean).join(' · ')}</Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Press and hold to choose a different file"
        onPress={openSyllabus}
        onLongPress={() => navigation.navigate('SyllabusPicker', { courseId: course.id })}
        style={styles.syllabus}
      >
        <Icon name={syllabus ? 'assignment' : 'search'} size={16} color="#ffffff" />
        <Text style={styles.syllabusText}>{syllabus ? 'Syllabus' : 'Find syllabus'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, paddingBottom: 16 },
  compact: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingBottom: 8 },
  title: { flex: 1, minWidth: 0, paddingHorizontal: 4 },
  compactName: { color: '#ffffff', fontSize: 17, fontWeight: '700', lineHeight: 20 },
  top: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -10, marginBottom: 4 },
  spacer: { flex: 1 },
  feedback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    marginHorizontal: 2,
  },
  code: { color: '#ffffff', fontSize: 12, fontWeight: '700', letterSpacing: 0.5, opacity: 0.92 },
  name: { color: '#ffffff', fontSize: 22, lineHeight: 26, fontWeight: '700', marginTop: 2, marginBottom: 4 },
  sub: { color: '#ffffff', fontSize: 13, opacity: 0.92 },
  syllabus: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  syllabusText: { color: '#ffffff', fontSize: textSizes.small, fontWeight: '700' },
});
