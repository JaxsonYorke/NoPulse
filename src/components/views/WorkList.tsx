import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import WorkRow from '../rows/WorkRow';
import { Chip, ChipBar } from '../ui/Chip';
import IconButton from '../ui/IconButton';
import TextButton from '../ui/TextButton';
import PopupMenu from '../overlays/Menu';
import CourseTabsSheet from '../overlays/CourseTabsSheet';
import { useSavedSetting } from '../../hooks/useSavedSetting';
import { useWorkFilterLayout, WorkFilterName } from '../../hooks/useCourseTabLayout';
import GroupTitle from '../ui/GroupTitle';
import { AnnouncementRowSkeleton, SkeletonGroupTitle } from '../ui/Skeletons';
import { useCourseWork } from '../../hooks/useCourseWork';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { WorkItem } from '../../utils/buildWorkItems';

type WorkFilter = 'all' | 'assignment' | 'quiz' | 'todo' | 'submitted' | 'graded';

const filters: { value: WorkFilter; label: WorkFilterName }[] = [
  { value: 'all', label: 'All' },
  { value: 'assignment', label: 'Assignments' },
  { value: 'quiz', label: 'Quizzes' },
  { value: 'todo', label: 'To do' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'graded', label: 'Graded' },
];

const views = ['list', 'status'] as const;
type WorkView = (typeof views)[number];

// The words for an item's status, for the "Grouped by status" view.
function statusGroup(item: WorkItem): string {
  if (item.status === 'overdue') return 'Overdue';
  if (item.status === 'todo') return 'To do';
  if (item.status === 'submitted' || item.status === 'done') return 'Submitted';
  if (item.status === 'graded') return 'Graded';
  return 'No due date';
}

function matches(item: WorkItem, filter: WorkFilter): boolean {
  switch (filter) {
    case 'assignment':
    case 'quiz':
      return item.type === filter;
    case 'todo':
      return item.status === 'todo' || item.status === 'overdue';
    case 'submitted':
      return item.status === 'submitted' || item.status === 'done';
    case 'graded':
      return item.status === 'graded';
    default:
      return true;
  }
}

// The Work tab of a course: its assignments and quizzes, with filters.
export default function WorkList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const { status, minutesSinceUpdate, items, refresh, isRefreshing } = useCourseWork(course);
  const [filter, setFilter] = useState<WorkFilter>('all');
  const { value: view, setValue: setView } = useSavedSetting<WorkView>('workView', 'list', views);
  const filterLayout = useWorkFilterLayout();
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isRearranging, setIsRearranging] = useState(false);
  const shownFilters = filters.filter((entry) => filterLayout.shown.includes(entry.label));
  shownFilters.sort((a, b) => filterLayout.shown.indexOf(a.label) - filterLayout.shown.indexOf(b.label));
  // A filter that was hidden while it was chosen falls back to All.
  const activeFilter = shownFilters.some((entry) => entry.value === filter) ? filter : 'all';
  const shown = items.filter((item) => matches(item, activeFilter));

  function renderContent() {
    if (status === 'loading') {
      return [0, 1].map((group) => (
        <View key={group}>
          <SkeletonGroupTitle />
          {[0, 1, 2].map((row) => (
            <AnnouncementRowSkeleton key={row} index={group * 3 + row} />
          ))}
        </View>
      ));
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load the work"
          message="Brightspace did not answer."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (items.length === 0) {
      return <CenteredMessage icon="assignment" title="No work" message="This course has no assignments or quizzes." />;
    }
    if (shown.length === 0) {
      return <CenteredMessage message="Nothing of this kind." />;
    }
    const nodes = [];
    let lastGroup = '';
    // "One list" keeps the items in due order with no headings; "Grouped by status" puts a heading per status.
    const ordered =
      view === 'status'
        ? ['Overdue', 'To do', 'Submitted', 'Graded', 'No due date'].flatMap((name) =>
            shown.filter((item) => statusGroup(item) === name),
          )
        : shown;
    for (const item of ordered) {
      const group = view === 'status' ? statusGroup(item) : '';
      if (view === 'status' && group !== lastGroup) {
        lastGroup = group;
        nodes.push(
          <GroupTitle
            key={`group-${group}`}
            label={`${group} · ${ordered.filter((o) => statusGroup(o) === group).length}`}
          />,
        );
      }
      nodes.push(<WorkRow key={item.id} item={item} />);
    }
    return nodes;
  }

  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      <ChipBar
        trailing={
          <>
            <TextButton small label="View ▾" onPress={() => setIsViewMenuOpen(true)} />
            <IconButton label="More" icon="more" size={20} onPress={() => setIsMoreOpen(true)} />
          </>
        }
      >
        {shownFilters.map((entry) => (
          <Chip
            key={entry.value}
            label={entry.label}
            selected={activeFilter === entry.value}
            onPress={() => setFilter(entry.value)}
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
      <PopupMenu
        low
        visible={isViewMenuOpen}
        onClose={() => setIsViewMenuOpen(false)}
        items={[
          { label: 'One list by due date', checked: view === 'list', onPress: () => void setView('list') },
          { label: 'Grouped by status', checked: view === 'status', onPress: () => void setView('status') },
        ]}
      />
      <PopupMenu
        low
        visible={isMoreOpen}
        onClose={() => setIsMoreOpen(false)}
        items={[{ label: 'Rearrange filters', icon: 'settings', onPress: () => setIsRearranging(true) }]}
      />
      <CourseTabsSheet<WorkFilterName>
        visible={isRearranging}
        title="Rearrange filters"
        shown={filterLayout.shown}
        hidden={filterLayout.hidden}
        locked="All"
        onChange={(next) => void filterLayout.setShown(next)}
        onReset={() => void filterLayout.setShown(null)}
        onClose={() => setIsRearranging(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
});
