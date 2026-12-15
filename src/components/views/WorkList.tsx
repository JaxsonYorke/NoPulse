import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import WorkRow from '../rows/WorkRow';
import { Chip, ChipBar } from '../ui/Chip';
import GroupTitle from '../ui/GroupTitle';
import { AnnouncementRowSkeleton, SkeletonGroupTitle } from '../ui/Skeletons';
import { useCourseWork } from '../../hooks/useCourseWork';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { WorkItem } from '../../utils/buildWorkItems';

type WorkFilter = 'all' | 'assignment' | 'quiz' | 'todo' | 'submitted' | 'graded';

const filters: { value: WorkFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'assignment', label: 'Assignments' },
  { value: 'quiz', label: 'Quizzes' },
  { value: 'todo', label: 'To do' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'graded', label: 'Graded' },
];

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
  const shown = items.filter((item) => matches(item, filter));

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
    for (const item of shown) {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        nodes.push(<GroupTitle key={`group-${item.group}`} label={item.group} />);
      }
      nodes.push(<WorkRow key={item.id} item={item} />);
    }
    return nodes;
  }

  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      <ChipBar>
        {filters.map((entry) => (
          <Chip
            key={entry.value}
            label={entry.label}
            selected={filter === entry.value}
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
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
});
