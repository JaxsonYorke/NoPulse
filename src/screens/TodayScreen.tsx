import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import CalendarView from '../components/views/CalendarView';
import CenteredMessage from '../components/layout/CenteredMessage';
import { Chip, ChipBar } from '../components/ui/Chip';
import CourseColourSheet from '../components/overlays/CourseColourSheet';
import DueItemRow from '../components/rows/DueItemRow';
import GroupTitle from '../components/ui/GroupTitle';
import OfflineNotice from '../components/layout/OfflineNotice';
import RowSheet from '../components/overlays/RowSheet';
import ScreenContainer from '../components/layout/ScreenContainer';
import SegmentedControl from '../components/ui/SegmentedControl';
import { SkeletonGroupTitle, TodayRowSkeleton } from '../components/ui/Skeletons';
import TimelineView from '../components/views/TimelineView';
import TopBar from '../components/layout/TopBar';
import FakeDataBanner from '../components/layout/FakeDataBanner';
import { useCourseColours } from '../hooks/useCourseColours';
import { useNow } from '../hooks/useNow';
import { useItemState } from '../hooks/useItemState';
import { useRowNotes } from '../hooks/useRowNotes';
import { useTheme } from '../hooks/useTheme';
import { useTodayData } from '../hooks/useTodayData';
import { CourseSummary } from '../types/course';
import { DueItem, DueItemType } from '../types/dueItem';
import { formatShortDate } from '../utils/formatDate';
import { formatHalifaxLongDate, formatHalifaxShortDate } from '../utils/halifaxTime';
import { courseColour, textSizes } from '../utils/theme';
import { quickReminder } from '../utils/reminderOptions';

type TodayView = 'list' | 'timeline' | 'calendar';

const typeChipLabels: Record<DueItemType, string> = {
  assignment: 'Assignments',
  quiz: 'Quizzes',
  discussion: 'Discussions',
  checklist: 'Checklists',
  event: 'Events',
};

export default function TodayScreen() {
  const { colors } = useTheme();
  const { status, minutesSinceUpdate, items, refresh, isRefreshing } = useTodayData();
  const now = useNow();
  const { getHue } = useCourseColours();
  const { reminders, setReminder } = useRowNotes();
  const { stateById, toggleDone, setNote } = useItemState();
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState<TodayView>('list');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [selectedOffset, setSelectedOffset] = useState(0);
  const [sheetItem, setSheetItem] = useState<DueItem | null>(null);
  const [colourCourse, setColourCourse] = useState<CourseSummary | null>(null);

  const today = new Date();

  // The chips are built from what is on screen: the kinds of work present, then the courses with something due.
  const kinds: DueItemType[] = [];
  const courses: CourseSummary[] = [];
  items.forEach((item) => {
    if (!kinds.includes(item.type)) kinds.push(item.type);
    if (!courses.some((course) => course.id === item.course.id)) courses.push(item.course);
  });
  const visibleItems = items.filter((item) => {
    if (filter === 'all') return true;
    if (filter.startsWith('course:')) return `course:${item.course.id}` === filter;
    return item.type === filter;
  });

  function renderRow(item: DueItem) {
    const doneAt = stateById[item.id]?.doneAt;
    const isDone = doneAt !== undefined;
    return (
      <DueItemRow
        key={item.id}
        item={item}
        courseHue={getHue(item.course)}
        doneDate={doneAt === undefined ? undefined : formatHalifaxShortDate(doneAt)}
        note={stateById[item.id]?.note}
        reminder={reminders[item.id]}
        menuItems={[
          { label: isDone ? 'Mark as not done' : 'Mark as done', icon: 'check', onPress: () => toggleDone(item.id) },
          { label: 'Add a note', icon: 'assignment', onPress: () => setSheetItem(item) },
          { label: 'Remind me tomorrow', icon: 'clock', onPress: () => setReminder(item.id, quickReminder) },
          {
            label: `Change colour of ${item.course.code}`,
            icon: 'courses',
            onPress: () => setColourCourse(item.course),
          },
        ]}
        // Opening an item will go to its course page, which is not designed yet.
        onPress={() => undefined}
        onToggleDone={() => toggleDone(item.id)}
        onPressCourse={() => setColourCourse(item.course)}
        onPressMore={() => setSheetItem(item)}
      />
    );
  }

  function renderList() {
    const counts: Record<string, number> = {};
    visibleItems.forEach((item) => {
      counts[item.group] = (counts[item.group] ?? 0) + 1;
    });
    const nodes = [];
    let lastGroup = '';
    for (const item of visibleItems) {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        const group = item.group;
        nodes.push(
          <GroupTitle
            key={`group-${group}`}
            label={`${group} · ${counts[group]}`}
            isCollapsed={!!collapsedGroups[group]}
            onPress={() => setCollapsedGroups((current) => ({ ...current, [group]: !current[group] }))}
          />,
        );
      }
      if (!collapsedGroups[item.group]) nodes.push(renderRow(item));
    }
    return nodes;
  }

  function renderContent() {
    if (status === 'loading') {
      return [0, 1].map((group) => (
        <View key={group}>
          <SkeletonGroupTitle />
          {[0, 1, 2].map((row) => (
            <TodayRowSkeleton key={row} index={group * 3 + row} />
          ))}
        </View>
      ));
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load what is due"
          message="Brightspace did not answer. Your saved data is still safe."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (items.length === 0) {
      return (
        <CenteredMessage icon="check" title="Nothing due" message="Nothing is due soon, and nothing is overdue." />
      );
    }
    if (view === 'timeline') {
      return (
        <TimelineView
          items={visibleItems}
          getHue={(item) => getHue(item.course)}
          doneIds={new Set(Object.keys(stateById).filter((id) => stateById[id].doneAt !== undefined))}
          onPressItem={() => undefined}
        />
      );
    }
    if (view === 'calendar') {
      const dayItems = visibleItems.filter((item) => item.dayOffset === selectedOffset);
      const selectedDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + selectedOffset);
      return (
        <>
          <CalendarView
            items={visibleItems}
            getHue={(item) => getHue(item.course)}
            selectedOffset={selectedOffset}
            onSelectDay={setSelectedOffset}
          />
          <GroupTitle label={`${formatShortDate(selectedDate)} · ${dayItems.length}`} />
          {dayItems.length ? dayItems.map(renderRow) : <CenteredMessage message="Nothing due this day." />}
        </>
      );
    }
    if (visibleItems.length === 0) {
      return <CenteredMessage message="Nothing of this kind." />;
    }
    return renderList();
  }

  const sheetCourse = sheetItem?.course ?? null;

  return (
    <ScreenContainer>
      <TopBar kind="main" title="Today" />
      {/* The list is real. Ticks and notes are saved on the phone. Reminders are kept only until the app closes (phase 6). */}
      <FakeDataBanner what="SAVING REMINDERS" />
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      <View style={[styles.dateLine, { backgroundColor: colors.surface }]}>
        <Text style={{ color: colors.muted, fontSize: textSizes.medium }}>{formatHalifaxLongDate(now)}</Text>
        <SegmentedControl
          selected={view}
          onChange={setView}
          options={[
            { value: 'list', label: 'List' },
            { value: 'timeline', label: 'Timeline' },
            { value: 'calendar', label: 'Calendar' },
          ]}
        />
      </View>
      <ChipBar>
        <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        {kinds.map((kind) => (
          <Chip key={kind} label={typeChipLabels[kind]} selected={filter === kind} onPress={() => setFilter(kind)} />
        ))}
        {courses.map((course) => (
          <Chip
            key={course.id}
            label={course.code}
            dotColour={courseColour(getHue(course), 45)}
            selected={filter === `course:${course.id}`}
            onPress={() => setFilter(`course:${course.id}`)}
          />
        ))}
      </ChipBar>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
      >
        {renderContent()}
      </ScrollView>
      <RowSheet
        title={sheetItem ? sheetItem.title : null}
        onClose={() => setSheetItem(null)}
        extraActions={
          sheetItem
            ? [
                {
                  label: stateById[sheetItem.id]?.doneAt !== undefined ? 'Mark as not done' : 'Mark as done',
                  icon: 'check',
                  onPress: () => toggleDone(sheetItem.id),
                },
                {
                  label: `Change the colour of ${sheetItem.course.code}`,
                  icon: 'courses',
                  onPress: () => setColourCourse(sheetCourse),
                },
              ]
            : []
        }
        note={sheetItem ? stateById[sheetItem.id]?.note : undefined}
        reminder={sheetItem ? reminders[sheetItem.id] : undefined}
        onSaveNote={(text) => sheetItem && setNote(sheetItem.id, text)}
        onSetReminder={(label) => sheetItem && setReminder(sheetItem.id, label)}
      />
      <CourseColourSheet course={colourCourse} onClose={() => setColourCourse(null)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  dateLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 10,
  },
  content: { flexGrow: 1, paddingBottom: 12 },
});
