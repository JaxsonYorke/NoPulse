import { StaticScreenProps } from '@react-navigation/native';
import { useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';

import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import CourseDetailsSheet from '../components/overlays/CourseDetailsSheet';
import PopupMenu from '../components/overlays/Menu';
import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import CourseHeader from '../components/layout/CourseHeader';
import UnderlineTabs from '../components/ui/UnderlineTabs';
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

// The tabs in the design, in its default order. Only News, Work and Grades are built so far (phase 5); the others say so.
const tabs = ['Overview', 'Content', 'Work', 'Discussions', 'Files', 'News', 'Grades'] as const;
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
      <CourseHeader
        course={course}
        hue={getHue(course)}
        onPressMore={() => setIsMenuOpen(true)}
        onNoSyllabus={() =>
          Alert.alert(
            'No syllabus found',
            'No file named syllabus or course outline was found in this course. Look in Files.',
          )
        }
      />
      <UnderlineTabs tabs={tabs} selected={tab} onSelect={setTab} />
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
  empty: { flex: 1 },
});
