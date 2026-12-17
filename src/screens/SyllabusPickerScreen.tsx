import { StackActions, StaticScreenProps, useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Text from '../components/ui/Text';

import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import FileTile from '../components/ui/FileTile';
import Icon from '../components/ui/Icon';
import TextButton from '../components/ui/TextButton';
import { useCourseContent } from '../hooks/useCourseContent';
import { useCoursesData } from '../hooks/useCoursesData';
import { useSyllabusChoice } from '../hooks/useSyllabusChoice';
import { useTheme } from '../hooks/useTheme';
import { Course } from '../types/course';
import { CourseFile, listCourseFiles } from '../utils/listCourseFiles';
import { textSizes } from '../utils/theme';
import { topicKind } from '../utils/topicKind';
import { topicScreenFor } from '../utils/topicScreenFor';

type Props = StaticScreenProps<{ courseId: string }>;

function kindOf(file: CourseFile) {
  return topicKind({
    id: file.id,
    title: file.name,
    isUnread: false,
    isBookmarked: false,
    isLocked: false,
    url: file.url,
  }).tile;
}

const looksLikeSyllabus = (file: CourseFile) => /syllab|course outline/i.test(file.name);

// Opened from "Find syllabus" and the course menu: lists every file in the course's Content so the person can say which one is the
// syllabus. The choice is kept per course and used by the Syllabus button (and later to read the grading scheme).
export default function SyllabusPickerScreen({ route }: Props) {
  const { courses } = useCoursesData();
  const course = courses.find((entry) => entry.id === route.params.courseId);
  if (!course) {
    return (
      <ScreenContainer>
        <TopBar kind="pushed" title="Choose the syllabus" />
        <CenteredMessage title="Reading your courses" message="One moment." />
      </ScreenContainer>
    );
  }
  return <SyllabusPicker course={course} />;
}

function SyllabusPicker({ course }: { course: Course }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { modules, status } = useCourseContent(course);
  const { chosenUrl, choose } = useSyllabusChoice(course.id);
  const [query, setQuery] = useState('');

  // Files that look like a syllabus come first, then the rest in course order.
  const files = useMemo(() => {
    const all = listCourseFiles(modules);
    const text = query.trim().toLowerCase();
    return all
      .filter((file) => !text || `${file.name} ${file.folder}`.toLowerCase().includes(text))
      .sort((a, b) => Number(looksLikeSyllabus(b)) - Number(looksLikeSyllabus(a)));
  }, [modules, query]);

  async function pick(file: CourseFile) {
    await choose(file.url);
    const url = file.url.startsWith('/') ? `${brightspaceBaseUrl}${file.url}` : file.url;
    navigation.dispatch(StackActions.replace(topicScreenFor(url), { url, title: file.name, courseId: course.id }));
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Choose the syllabus" />
      <View style={[styles.search, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
        <View style={[styles.searchBox, { backgroundColor: colors.surfaceRaised }]}>
          <Icon name="search" size={18} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search the course's files"
            placeholderTextColor={colors.muted}
            style={{ flex: 1, color: colors.text, fontSize: textSizes.medium, paddingVertical: 8 }}
          />
        </View>
      </View>
      {chosenUrl ? (
        <View style={[styles.clear, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
          <TextButton
            small
            label="Go back to finding it automatically"
            onPress={() => void choose('').then(() => navigation.goBack())}
          />
        </View>
      ) : null}
      <FlatList
        style={{ backgroundColor: colors.background }}
        data={files}
        keyExtractor={(file) => file.id}
        ListEmptyComponent={
          <CenteredMessage
            title={status === 'loading' ? 'Reading the course' : 'No files'}
            message={
              status === 'loading'
                ? 'Looking through the Content.'
                : query
                  ? `No files match "${query.trim()}".`
                  : 'This course has no files in its Content.'
            }
          />
        }
        renderItem={({ item: file }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => void pick(file)}
            style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
          >
            <FileTile kind={kindOf(file)} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: colors.text, fontSize: textSizes.large, lineHeight: 21 }}>{file.name}</Text>
              <Text numberOfLines={1} style={{ color: colors.muted, fontSize: textSizes.small }}>
                {file.folder}
                {looksLikeSyllabus(file) ? ' · Looks like a syllabus' : ''}
              </Text>
            </View>
            {file.url === chosenUrl ? <Icon name="check" size={20} color={colors.accentInk} /> : null}
          </Pressable>
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderRadius: 999 },
  clear: { paddingHorizontal: 8, borderBottomWidth: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
});
