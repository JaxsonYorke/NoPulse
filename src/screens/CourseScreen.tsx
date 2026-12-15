import { StaticScreenProps } from '@react-navigation/native';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import CourseDetailsSheet from '../components/overlays/CourseDetailsSheet';
import PopupMenu from '../components/overlays/Menu';
import IconButton from '../components/ui/IconButton';
import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import { Chip, ChipBar } from '../components/ui/Chip';
import ContentList from '../components/views/ContentList';
import DiscussionList from '../components/views/DiscussionList';
import OverviewList from '../components/views/OverviewList';
import FileList from '../components/views/FileList';
import GradesList from '../components/views/GradesList';
import WorkList from '../components/views/WorkList';
import AnnouncementList from '../components/views/AnnouncementList';
import { useCourseColours } from '../hooks/useCourseColours';
import { useCoursesData } from '../hooks/useCoursesData';
import { useTheme } from '../hooks/useTheme';
import { courseColour, textSizes } from '../utils/theme';

// The tabs in the design, in its default order. Only News, Work and Grades are built so far (phase 5); the others say so.
const tabs = ['Overview', 'Content', 'Files', 'News', 'Work', 'Grades', 'Discussions'] as const;
type Tab = (typeof tabs)[number];

type CourseScreenProps = StaticScreenProps<{ courseId: string }>;

export default function CourseScreen({ route }: CourseScreenProps) {
  const { colors } = useTheme();
  const { courses, status, originals, prefs, saveDetails } = useCoursesData();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const { getHue } = useCourseColours();
  // Opens on the Overview, like the design.
  const [tab, setTab] = useState<Tab>('Overview');
  const course = courses.find((candidate) => candidate.id === route.params.courseId);

  if (!course) {
    return (
      <ScreenContainer>
        <TopBar kind="pushed" title="Course" />
        <CenteredMessage
          title={status === 'loading' ? 'Loading' : 'Course not found'}
          message={status === 'loading' ? '' : 'This course is not in your list.'}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <TopBar
        kind="pushed"
        title={course.code || course.name}
        action={<IconButton label="More" icon="more" onPress={() => setIsMenuOpen(true)} />}
      />
      <View style={[styles.heading, { backgroundColor: courseColour(getHue(course), 45) }]}>
        <Text style={styles.name}>{course.name}</Text>
        {course.term ? <Text style={styles.term}>{course.term}</Text> : null}
      </View>
      <ChipBar>
        {tabs.map((name) => (
          <Chip key={name} label={name} selected={tab === name} onPress={() => setTab(name)} />
        ))}
      </ChipBar>
      {tab === 'Files' ? (
        <FileList course={course} />
      ) : tab === 'Overview' ? (
        <OverviewList course={course} onSeeAll={setTab} />
      ) : tab === 'Discussions' ? (
        <DiscussionList course={course} />
      ) : tab === 'Content' ? (
        <ContentList course={course} />
      ) : tab === 'News' ? (
        <AnnouncementList courseId={course.id} />
      ) : tab === 'Work' ? (
        <WorkList course={course} />
      ) : tab === 'Grades' ? (
        <GradesList course={course} />
      ) : (
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <CenteredMessage title={`${tab} is not built yet`} message="This tab is coming in a later step." />
        </View>
      )}
      <PopupMenu
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        items={[
          { label: 'Edit details', icon: 'settings', onPress: () => setIsEditing(true) },
          {
            label: 'Open in browser',
            icon: 'external',
            onPress: () => void Linking.openURL(`${brightspaceBaseUrl}/d2l/home/${course.id}`),
          },
        ]}
      />
      <CourseDetailsSheet
        course={isEditing ? course : null}
        original={originals[course.id]}
        prefs={prefs[course.id]}
        onSave={(newPrefs) => saveDetails(course.id, newPrefs)}
        // The colour sheet lives on the Courses and Today screens; here the person can use the Courses list for it.
        onChangeColour={() => setIsEditing(false)}
        onClose={() => setIsEditing(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heading: { paddingHorizontal: 16, paddingVertical: 12 },
  name: { color: '#ffffff', fontSize: textSizes.large, fontWeight: '700' },
  term: { color: '#ffffff', fontSize: textSizes.small, marginTop: 2, opacity: 0.9 },
  empty: { flex: 1 },
});
