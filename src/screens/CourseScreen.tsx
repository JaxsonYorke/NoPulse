import { StaticScreenProps, useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import CourseColourSheet from '../components/overlays/CourseColourSheet';
import CourseDetailsSheet from '../components/overlays/CourseDetailsSheet';
import PopupMenu from '../components/overlays/Menu';
import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import CourseTabsSheet from '../components/overlays/CourseTabsSheet';
import { CourseTab, OverviewWidget, useCourseTabLayout, useOverviewLayout } from '../hooks/useCourseTabLayout';
import CourseHeader from '../components/layout/CourseHeader';
import UnderlineTabs from '../components/ui/UnderlineTabs';
import ContentList from '../components/views/ContentList';
import DiscussionList from '../components/views/DiscussionList';
import OverviewList from '../components/views/OverviewList';
import FileList from '../components/views/FileList';
import GradesList from '../components/views/GradesList';
import WorkList from '../components/views/WorkList';
import BookmarksList from '../components/views/BookmarksList';
import CourseToolView from '../components/views/CourseToolView';
import AnnouncementList from '../components/views/AnnouncementList';
import { useCourseColours } from '../hooks/useCourseColours';
import { useCoursesData } from '../hooks/useCoursesData';
import { useSession } from '../hooks/useSession';
import { useTheme } from '../hooks/useTheme';

type Tab = CourseTab;

type CourseScreenProps = StaticScreenProps<{ courseId: string; targetTab?: Tab }>;

export default function CourseScreen({ route }: CourseScreenProps) {
  const { colors } = useTheme();
  const { courses, status, originals, prefs, saveDetails, changePrefs } = useCoursesData();
  const navigation = useNavigation();
  const [isColouring, setIsColouring] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isRearranging, setIsRearranging] = useState(false);
  const [isRearrangingOverview, setIsRearrangingOverview] = useState(false);
  const { user } = useSession();
  const tabLayout = useCourseTabLayout();
  const overviewLayout = useOverviewLayout();
  const { getHue } = useCourseColours();
  // Opens on the Overview, like the design.
  const [tab, setTab] = useState<Tab>('Overview');
  const course = courses.find((candidate) => candidate.id === route.params.courseId);
  const targetTab = route.params.targetTab;
  const [hasSwitchedToTargetTab, setHasSwitchedToTargetTab] = useState(false);

  // If the screen was opened with a target tab, switch to it. This is only done once so users should be able to switch tabs without it jumping back to the target tab.

  if (!hasSwitchedToTargetTab && targetTab && targetTab !== tab) {
    setTab(targetTab);
    console.log(`CourseScreen: switching to target tab ${targetTab}`);
    setHasSwitchedToTargetTab(true);
  }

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
        isCompact={tab !== 'Overview'}
        onPressMore={() => setIsMenuOpen(true)}
      />
      <UnderlineTabs
        tabs={tabLayout.shown}
        selected={tab}
        onSelect={(tab) => {
          setTab(tab);
          console.log(`CourseScreen: switching to tab ${tab}`);
        }}
      />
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
      ) : tab === 'Bookmarks' ? (
        <BookmarksList course={course} />
      ) : tab === 'Attendance' ? (
        <CourseToolView path={`/d2l/lms/attendance/index.d2l?ou=${course.id}`} />
      ) : tab === 'Progress' ? (
        <CourseToolView path={`/d2l/le/userprogress/${user?.Identifier ?? ''}/${course.id}/Summary`} />
      ) : (
        <View style={[styles.empty, { backgroundColor: colors.background }]}>
          <CenteredMessage
            icon="check"
            title="Completion is in Progress"
            message="Brightspace does not give the app a list of which topics are complete. The Progress tab shows how much of the content you have completed."
            buttonLabel="Open Progress"
            onButtonPress={() => setTab('Progress')}
          />
        </View>
      )}
      <PopupMenu
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        items={[
          tab === 'Overview'
            ? { label: 'Rearrange this page', icon: 'settings', onPress: () => setIsRearrangingOverview(true) }
            : { label: 'Rearrange tabs', icon: 'settings', onPress: () => setIsRearranging(true) },
          ...(tab === 'Overview'
            ? [{ label: 'Rearrange tabs', icon: 'filter' as const, onPress: () => setIsRearranging(true) }]
            : []),
          {
            label: 'Choose the syllabus file',
            icon: 'assignment',
            onPress: () => navigation.navigate('SyllabusPicker', { courseId: course.id }),
          },
          { label: 'Edit details', icon: 'settings', onPress: () => setIsEditing(true) },
          { label: 'Change colour', icon: 'courses', onPress: () => setIsColouring(true) },
          {
            label: 'Open in browser',
            icon: 'external',
            onPress: () => void Linking.openURL(`${brightspaceBaseUrl}/d2l/home/${course.id}`),
          },
          {
            label: 'Hide this course',
            icon: 'close',
            onPress: () => {
              void changePrefs(course.id, { isHidden: true });
              navigation.goBack();
            },
          },
        ]}
      />
      <CourseTabsSheet
        visible={isRearranging}
        shown={tabLayout.shown}
        hidden={tabLayout.hidden}
        locked="Overview"
        onChange={(next) => {
          void tabLayout.setShown(next);
          // The open tab may have just been hidden.
          if (!next.includes(tab)) setTab('Overview');
        }}
        onReset={() => void tabLayout.setShown(null)}
        onClose={() => setIsRearranging(false)}
      />
      <CourseTabsSheet<OverviewWidget>
        visible={isRearrangingOverview}
        title="Rearrange Overview"
        shown={overviewLayout.shown}
        hidden={overviewLayout.hidden}
        onChange={(next) => void overviewLayout.setShown(next)}
        onReset={() => void overviewLayout.setShown(null)}
        onClose={() => setIsRearrangingOverview(false)}
      />
      <CourseColourSheet course={isColouring ? course : null} onClose={() => setIsColouring(false)} />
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
