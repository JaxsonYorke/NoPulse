import { useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Switch, View } from 'react-native';
import Text from '../components/ui/Text';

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
import { useCourseColours } from '../hooks/useCourseColours';
import { useNow } from '../hooks/useNow';
import { useItemState } from '../hooks/useItemState';
import { useNotificationSync } from '../hooks/useNotificationSync';
import { useReminders } from '../hooks/useReminders';
import { useTheme } from '../hooks/useTheme';
import { useAvailableUpdate } from '../hooks/useAvailableUpdate';
import { useWidgetSync } from '../hooks/useWidgetSync';
import { useCalendarSync } from '../hooks/useCalendarSync';
import { useTodayData } from '../hooks/useTodayData';
import { trackFeature } from '../api/analytics';
import { CourseSummary } from '../types/course';
import { DueItem, DueItemType } from '../types/dueItem';
import { formatHalifaxDayLabel, formatHalifaxLongDate, formatHalifaxShortDate } from '../utils/halifaxTime';
import { courseColour, textSizes } from '../utils/theme';
import { formatReminderTime, quickReminder, reminderGroupFor } from '../utils/reminderOptions';
import { buildReminderItems } from '../utils/buildDueItems';
import ReminderRow from '../components/rows/ReminderRow';
import TextButton from '../components/ui/TextButton';

type TodayView = 'list' | 'timeline' | 'calendar';

const typeChipLabels: Record<DueItemType, string> = {
  assignment: 'Assignments',
  quiz: 'Quizzes',
  discussion: 'Discussions',
  checklist: 'Checklists',
  event: 'Events',
  reminder: 'Reminders',
};

export default function TodayScreen() {
  const { colors } = useTheme();
  const { stateById, toggleDone, setNote } = useItemState();
  const [showPast, setShowPast] = useState(false);
  // Which items are ticked done, for the Past group (and the faded timeline cards).
  const doneIds = useMemo(
    () => new Set(Object.keys(stateById).filter((id) => stateById[id].doneAt !== undefined)),
    [stateById],
  );
  const pastOptions = useMemo(() => (showPast ? { doneIds } : undefined), [showPast, doneIds]);
  const {
    status,
    minutesSinceUpdate,
    items,
    hasNoCourses,
    isUpdating,
    pendingCourseCount,
    failedCourseCount,
    refresh,
    isRefreshing,
  } = useTodayData(pastOptions);
  useNotificationSync(items, doneIds);
  useCalendarSync();
  // Looks for a newer release once a day when the app opens (Profile and About show the result).
  useAvailableUpdate(false);
  useWidgetSync();
  const now = useNow();
  const { getHue } = useCourseColours();
  const navigation = useNavigation();
  const { reminders, finish: finishReminder, setForItem } = useReminders();
  const [filter, setFilter] = useState('all');
  const [view, setView] = useState<TodayView>('list');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [selectedOffset, setSelectedOffset] = useState(0);
  const [sheetItem, setSheetItem] = useState<DueItem | null>(null);
  const [colourCourse, setColourCourse] = useState<CourseSummary | null>(null);

  // Each item's reminder, in words, for the line under its row.
  const reminderLabels: Record<string, string> = {};
  reminders.forEach((reminder) => {
    if (reminder.itemId) reminderLabels[reminder.itemId] = formatReminderTime(reminder.remindAt, now);
  });
  // Reminders sit beside what is due on the Timeline and Calendar, with the All filter only (design).
  const reminderItems =
    filter === 'all'
      ? buildReminderItems(
          reminders,
          items.map((item) => item.course),
          now,
        )
      : [];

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

  // A reminder row finishes the reminder. Any other row toggles its done tick.
  function toggle(item: DueItem) {
    if (item.type === 'reminder') {
      finishReminder(Number(item.id.slice('reminder:'.length)));
    } else {
      toggleDone(item.id);
    }
  }

  // An assignment opens its page, a reminder opens the Reminders page, and any other item (quiz, discussion, event, checklist)
  // opens its course. Their own pages come with Phase 8.
  function openItem(item: DueItem) {
    const [kind, courseId, folderId] = item.id.split(':');
    if (item.type === 'reminder') {
      navigation.navigate('Reminders');
    } else if (kind === 'assignment' && courseId && folderId) {
      navigation.navigate('Assignment', {
        courseId,
        folderId,
        title: item.title,
        dueLabel: item.dueLabel,
        statusLabel: item.submittedDate ? `Submitted ${item.submittedDate}` : '',
      });
    } else if (item.course.id) {
      navigation.navigate('Course', { courseId: item.course.id });
    }
  }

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
        reminder={reminderLabels[item.id]}
        menuItems={[
          { label: isDone ? 'Mark as not done' : 'Mark as done', icon: 'check', onPress: () => toggle(item) },
          { label: 'Add a note', icon: 'assignment', onPress: () => setSheetItem(item) },
          {
            label: 'Remind me tomorrow',
            icon: 'clock',
            onPress: () => setForItem({ id: item.id, title: item.title, courseId: item.course.id }, quickReminder),
          },
          {
            label: `Change colour of ${item.course.code}`,
            icon: 'courses',
            onPress: () => setColourCourse(item.course),
          },
        ]}
        onPress={() => openItem(item)}
        onToggleDone={() => toggle(item)}
        onPressCourse={() => setColourCourse(item.course)}
        onPressMore={() => setSheetItem(item)}
      />
    );
  }

  // Missed reminders and ones due today sit at the top of the list, with a link to all of them (design).
  function renderRemindersCard() {
    const soon = reminders.filter((reminder) => ['Missed', 'Today'].includes(reminderGroupFor(reminder.remindAt, now)));
    // Like the design: with nothing missed or due today there is no card, so no empty "Reminders · 0" header.
    if (soon.length === 0) return null;
    return (
      <View>
        <View style={styles.remindersHeader}>
          <GroupTitle label={`Reminders · ${soon.length}`} />
          <TextButton label="See all" small onPress={() => navigation.navigate('Reminders')} />
        </View>
        {soon.map((reminder) => {
          const course = items.find((item) => item.course.id === reminder.courseId)?.course;
          return (
            <ReminderRow
              key={reminder.id}
              title={reminder.title}
              courseCode={course?.code}
              courseHue={course ? getHue(course) : undefined}
              whenLabel={formatReminderTime(reminder.remindAt, now)}
              isMissed={reminderGroupFor(reminder.remindAt, now) === 'Missed'}
              onFinish={() => finishReminder(reminder.id)}
              onPressMore={() => navigation.navigate('Reminders')}
            />
          );
        })}
      </View>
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

  function renderPartialLoadStatus() {
    if (pendingCourseCount === 0 && failedCourseCount === 0) return null;
    return (
      <>
        {pendingCourseCount > 0 ? (
          <View>
            <SkeletonGroupTitle />
            {[0, 1, 2].map((row) => (
              <TodayRowSkeleton key={row} index={items.length + row} />
            ))}
          </View>
        ) : null}
        {failedCourseCount > 0 ? (
          <View style={styles.partialError}>
            <Text style={{ color: colors.danger, fontSize: textSizes.small, flex: 1 }}>
              Due items could not load for {failedCourseCount} {failedCourseCount === 1 ? 'course' : 'courses'}.
            </Text>
            <TextButton label="Try again" onPress={refresh} small />
          </View>
        ) : null}
      </>
    );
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
    // Every current course that is not hidden shows here, so this only happens when all of them are hidden.
    if (hasNoCourses && reminders.length === 0) {
      return (
        <CenteredMessage
          icon="courses"
          title="No courses to show"
          message="Every current course is hidden. Open the Hidden section at the bottom of Courses to bring one back."
        />
      );
    }
    if (items.length === 0 && (pendingCourseCount > 0 || failedCourseCount > 0)) {
      return (
        <>
          {filter === 'all' ? renderRemindersCard() : null}
          {renderPartialLoadStatus()}
        </>
      );
    }
    // Timeline and Calendar still show when nothing is due, so the person can go back to earlier days.
    if (view === 'list' && items.length === 0 && reminders.length === 0) {
      return (
        <CenteredMessage icon="check" title="Nothing due" message="Nothing is due soon, and nothing is overdue." />
      );
    }
    if (view === 'timeline') {
      return (
        <>
          <TimelineView
            items={[...visibleItems, ...reminderItems]}
            getHue={(item) => getHue(item.course)}
            doneIds={doneIds}
            onPressItem={openItem}
            isPastOn={showPast}
          />
          {renderPartialLoadStatus()}
        </>
      );
    }
    if (view === 'calendar') {
      const calendarItems = [...visibleItems, ...reminderItems];
      const dayItems = calendarItems.filter((item) => item.dayOffset === selectedOffset);
      return (
        <>
          <CalendarView
            items={calendarItems}
            getHue={(item) => getHue(item.course)}
            selectedOffset={selectedOffset}
            onSelectDay={setSelectedOffset}
          />
          <GroupTitle label={`${formatHalifaxDayLabel(selectedOffset, now)} · ${dayItems.length}`} />
          {dayItems.length ? dayItems.map(renderRow) : <CenteredMessage message="Nothing due this day." />}
          {renderPartialLoadStatus()}
        </>
      );
    }
    if (visibleItems.length === 0 && filter !== 'all') {
      return <CenteredMessage message="Nothing of this kind." />;
    }
    return (
      <>
        {filter === 'all' ? renderRemindersCard() : null}
        {hasNoCourses ? (
          <CenteredMessage
            icon="courses"
            title="No courses to show"
            message="Every current course is hidden. Open the Hidden section at the bottom of Courses to bring one back."
          />
        ) : null}
        {renderList()}
        {renderPartialLoadStatus()}
      </>
    );
  }

  const sheetCourse = sheetItem?.course ?? null;

  return (
    <ScreenContainer>
      <TopBar kind="main" title="Today" />
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      {isUpdating && status !== 'loading' ? (
        <View style={[styles.updating, { backgroundColor: colors.surface }]}>
          <ActivityIndicator size="small" color={colors.muted} />
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>Updating…</Text>
        </View>
      ) : null}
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
      <ChipBar
        trailing={
          <View style={styles.pastSwitch}>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>Past</Text>
            <Switch
              accessibilityLabel="Show past work"
              value={showPast}
              onValueChange={(isOn) => {
                setShowPast(isOn);
                if (isOn) trackFeature('past work shown');
              }}
              trackColor={{ false: colors.surfaceRaised, true: colors.accent }}
              thumbColor={showPast ? colors.accentText : colors.muted}
            />
          </View>
        }
      >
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
        reminder={sheetItem ? reminderLabels[sheetItem.id] : undefined}
        onSaveNote={(text) => sheetItem && setNote(sheetItem.id, text)}
        onSetReminder={(label) =>
          sheetItem && setForItem({ id: sheetItem.id, title: sheetItem.title, courseId: sheetItem.course.id }, label)
        }
      />
      <CourseColourSheet course={colourCourse} onClose={() => setColourCourse(null)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pastSwitch: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  updating: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingTop: 6 },
  dateLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 10,
  },
  remindersHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingRight: 8 },
  partialError: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  content: { flexGrow: 1, paddingBottom: 12 },
});
