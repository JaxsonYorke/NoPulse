import { useNavigation } from '@react-navigation/native';
import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import CenteredMessage from '../components/layout/CenteredMessage';
import { Chip, ChipBar } from '../components/ui/Chip';
import CourseCard from '../components/rows/CourseCard';
import CourseColourSheet from '../components/overlays/CourseColourSheet';
import CourseDetailsSheet from '../components/overlays/CourseDetailsSheet';
import CourseRow from '../components/rows/CourseRow';
import GroupTitle from '../components/ui/GroupTitle';
import HiddenCoursesSection from '../components/rows/HiddenCoursesSection';
import IconButton from '../components/ui/IconButton';
import PopupMenu from '../components/overlays/Menu';
import OfflineNotice from '../components/layout/OfflineNotice';
import ScreenContainer from '../components/layout/ScreenContainer';
import { CourseCardSkeleton, CourseRowSkeleton } from '../components/ui/Skeletons';
import TopBar from '../components/layout/TopBar';
import { useSavedSetting } from '../hooks/useSavedSetting';
import { useCourseColours } from '../hooks/useCourseColours';
import { getInstructors } from '../repository/instructorRepository';
import { useTodayData } from '../hooks/useTodayData';
import { useCoursesData } from '../hooks/useCoursesData';
import { useTheme } from '../hooks/useTheme';
import { Course, CourseSummary } from '../types/course';

type CourseLayout = 'cards' | 'compact';
type CourseSort = 'name' | 'due';

export default function CoursesScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, courses, originals, prefs, saveDetails, changePrefs, refresh, isRefreshing } =
    useCoursesData();
  const { getHue } = useCourseColours();
  const [showPast, setShowPast] = useState(false);
  // Cards or compact list is a setting in the ⋯ menu (decision 0013), remembered on the phone.
  const { value: layout, setValue: setLayout } = useSavedSetting<CourseLayout>('coursesLayout', 'cards', [
    'cards',
    'compact',
  ]);
  const [sort, setSort] = useState<CourseSort>('name');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [colourCourse, setColourCourse] = useState<CourseSummary | null>(null);
  const [detailsCourse, setDetailsCourse] = useState<Course | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const { items: dueItems } = useTodayData();
  const nextDueAt: Record<string, number> = {};
  for (const item of dueItems) {
    nextDueAt[item.course.id] = Math.min(nextDueAt[item.course.id] ?? Infinity, item.dueAt);
  }

  // Hidden courses leave the lists and fold into a Hidden section at the bottom (design: CoursesScreen).
  const hiddenCourses = courses.filter((course) => course.isHidden);
  // Instructors are asked about only for current courses that follow Dal's pattern (they have a term), so a few requests at most.
  const instructorCourses = courses.filter((course) => !course.isPast && course.canOpen && course.term);
  const instructorQueries = useQueries({
    queries: instructorCourses.map((course) => ({
      queryKey: ['instructors', course.id],
      queryFn: () => getInstructors(course.id),
      staleTime: 60 * 60 * 1000,
      retry: false,
    })),
  });
  const instructorsByCourse: Record<string, string> = {};
  instructorCourses.forEach((course, index) => {
    const names = instructorQueries[index].data?.data ?? [];
    if (names.length > 0) instructorsByCourse[course.id] = names.slice(0, 2).join(', ');
  });

  // The "due soon" pill and the "Next:" line come from Today's data, so only pinned courses have them (see the sort above).
  const upcomingItems = dueItems
    .filter((item) => !item.isOverdue && !item.submittedDate)
    .sort((a, b) => a.dueAt - b.dueAt);
  const visibleCourses = courses
    .filter((course) => !course.isHidden)
    .map((course) => {
      const own = upcomingItems.filter((item) => item.course.id === course.id);
      const withInstructors = instructorsByCourse[course.id]
        ? { ...course, term: `${course.term} · ${instructorsByCourse[course.id]}` }
        : course;
      if (own.length === 0) return withInstructors;
      return {
        ...withInstructors,
        dueCount: own.filter((item) => item.isSoon).length,
        nextDue: `${own[0].title} · ${own[0].dueLabel}`,
      };
    });
  const currentCourses = visibleCourses.filter((course) => !course.isPast);
  const pastCourses = visibleCourses.filter((course) => course.isPast);
  const shownCourses = (showPast ? pastCourses : currentCourses).slice();
  if (sort === 'due') {
    // Courses with something coming up first, soonest first; the rest keep their order. Only pinned courses are asked about
    // (the same data as Today), so an unpinned course counts as having nothing due.
    shownCourses.sort((a, b) => (nextDueAt[a.id] ?? Infinity) - (nextDueAt[b.id] ?? Infinity) || 0);
  }
  const pinnedCourses = shownCourses.filter((course) => course.isPinned);
  const otherCourses = shownCourses.filter((course) => !course.isPinned);

  function renderCourse(course: Course) {
    const menuItems = [
      {
        label: course.isPinned ? 'Unpin' : 'Pin to the top',
        icon: 'pin' as const,
        onPress: () => changePrefs(course.id, { isPinned: course.isPinned ? undefined : true }),
      },
      { label: 'Hide this course', icon: 'close' as const, onPress: () => changePrefs(course.id, { isHidden: true }) },
      { label: 'Edit details', icon: 'settings' as const, onPress: () => setDetailsCourse(course) },
      {
        label: `Change colour of ${course.code || course.name}`,
        icon: 'courses' as const,
        onPress: () => setColourCourse(course),
      },
      ...(course.canOpen
        ? [
            {
              label: 'Open course',
              icon: 'forward' as const,
              onPress: () => navigation.navigate('Course', { courseId: course.id }),
            },
          ]
        : []),
    ];
    const common = {
      course,
      hue: getHue(course),
      menuItems,
      // A course from an earlier term is listed but cannot be opened: Brightspace answers 403 for its pages.
      onPress: () => (course.canOpen ? navigation.navigate('Course', { courseId: course.id }) : undefined),
      onPressColour: () => setColourCourse(course),
    };
    return layout === 'cards' ? <CourseCard key={course.id} {...common} /> : <CourseRow key={course.id} {...common} />;
  }

  function renderContent() {
    if (status === 'loading') {
      return layout === 'cards'
        ? [0, 1, 2].map((index) => <CourseCardSkeleton key={index} />)
        : [0, 1, 2, 3, 4, 5, 6, 7].map((index) => <CourseRowSkeleton key={index} index={index} />);
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load your courses"
          message="Brightspace did not answer. Your saved data is still safe."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (shownCourses.length === 0) {
      return showPast ? (
        <CenteredMessage
          icon="courses"
          title="No past courses"
          message="Courses from earlier terms will be listed here."
        />
      ) : (
        <CenteredMessage
          icon="courses"
          title="No current courses"
          message="Courses for a new term show up here when they open."
          buttonLabel="Show past courses"
          onButtonPress={() => setShowPast(true)}
        />
      );
    }
    return (
      <>
        {pinnedCourses.length ? <GroupTitle label="Pinned" /> : null}
        {pinnedCourses.map(renderCourse)}
        {pinnedCourses.length && otherCourses.length ? <GroupTitle label={showPast ? 'Earlier' : 'This term'} /> : null}
        {otherCourses.map(renderCourse)}
        <View style={{ height: 12 }} />
      </>
    );
  }

  return (
    <ScreenContainer>
      <TopBar kind="main" title="Courses" />
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      <ChipBar trailing={<IconButton label="View options" icon="more" onPress={() => setIsMenuOpen(true)} />}>
        <Chip label={`Current ${currentCourses.length}`} selected={!showPast} onPress={() => setShowPast(false)} />
        <Chip label={`Past ${pastCourses.length}`} selected={showPast} onPress={() => setShowPast(true)} />
      </ChipBar>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
      >
        {renderContent()}
        {status === 'loading' || status === 'error' ? null : (
          <HiddenCoursesSection
            courses={hiddenCourses}
            hueFor={getHue}
            isOpen={showHidden}
            onToggle={() => setShowHidden(!showHidden)}
            onUnhide={(course) => changePrefs(course.id, { isHidden: undefined })}
          />
        )}
      </ScrollView>
      <PopupMenu
        low
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        items={[
          { label: 'Cards', checked: layout === 'cards', onPress: () => setLayout('cards') },
          { label: 'Compact list', checked: layout === 'compact', onPress: () => setLayout('compact') },
          { label: 'Sort by name', checked: sort === 'name', onPress: () => setSort('name') },
          { label: 'Sort by what is due next', checked: sort === 'due', onPress: () => setSort('due') },
        ]}
      />
      <CourseColourSheet course={colourCourse} onClose={() => setColourCourse(null)} />
      <CourseDetailsSheet
        course={detailsCourse}
        original={detailsCourse ? originals[detailsCourse.id] : undefined}
        prefs={detailsCourse ? prefs[detailsCourse.id] : undefined}
        onSave={(newPrefs) => detailsCourse && saveDetails(detailsCourse.id, newPrefs)}
        onChangeColour={() => {
          setColourCourse(detailsCourse);
          setDetailsCourse(null);
        }}
        onClose={() => setDetailsCourse(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
});
