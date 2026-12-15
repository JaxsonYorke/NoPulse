import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useCensorMode } from '../../hooks/useCensorMode';
import { useCourseGrades } from '../../hooks/useCourseGrades';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { textSizes } from '../../utils/theme';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import { Chip, ChipBar } from '../ui/Chip';
import GroupTitle from '../ui/GroupTitle';
import HiddenValue from '../ui/HiddenValue';
import Icon from '../ui/Icon';
import Pill from '../ui/Pill';
import { AnnouncementRowSkeleton } from '../ui/Skeletons';

// The Grades tab of a course: each grade item with its weight and the student's value. Censor mode hides the values until tapped.
export default function GradesList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, rows, standing, assignments, refresh, isRefreshing } = useCourseGrades(course);
  const { isCensored, setCensored } = useCensorMode();
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  function toggleCensor() {
    setRevealedIds({});
    return setCensored(!isCensored);
  }

  function renderContent() {
    if (status === 'loading') {
      return [0, 1, 2, 3, 4].map((index) => <AnnouncementRowSkeleton key={index} index={index} />);
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load the grades"
          message="Brightspace did not answer."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (rows.length === 0) {
      return <CenteredMessage icon="grades" title="No grades" message="This course has no grade items yet." />;
    }
    const isStandingHidden = isCensored && !revealedIds.standing;
    const items = rows.map((row) => {
      const assignment = assignments[row.id];
      return (
        <Pressable
          key={row.id}
          disabled={!assignment}
          accessibilityRole={assignment ? 'button' : undefined}
          onPress={() =>
            assignment &&
            navigation.navigate('Assignment', {
              courseId: course.id,
              folderId: assignment.folderId,
              title: assignment.title,
              dueLabel: '',
              statusLabel: row.valueText ? 'Graded' : '',
            })
          }
          style={[styles.row, { borderBottomColor: colors.line, backgroundColor: colors.surface }]}
        >
          <View style={styles.name}>
            <Text style={{ color: colors.text, fontSize: textSizes.large, lineHeight: 21 }}>{row.name}</Text>
            <View style={styles.meta}>
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
                {row.weight !== null ? `Weight ${row.weight}%` : 'No weight given'}
              </Text>
              {row.hasFeedback ? <Pill tone="new" icon="check" label="Feedback" /> : null}
            </View>
          </View>
          {row.valueText ? (
            <HiddenValue
              isHidden={isCensored && !revealedIds[row.id]}
              onReveal={() => setRevealedIds((current) => ({ ...current, [row.id]: true }))}
              style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700' }}
            >
              {row.valueText}
            </HiddenValue>
          ) : (
            <Text style={{ color: colors.muted, fontSize: textSizes.medium }}>Not graded</Text>
          )}
          {assignment ? <Icon name="forward" size={16} color={colors.muted} /> : null}
        </Pressable>
      );
    });
    return (
      <>
        {standing ? (
          <View style={[styles.standing, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
            <HiddenValue
              isHidden={isStandingHidden}
              onReveal={() => setRevealedIds((current) => ({ ...current, standing: true }))}
              style={{ color: colors.text, fontSize: 34, fontWeight: '800' }}
            >
              {`${standing.percent}%`}
            </HiddenValue>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              {standing.isWeighted ? 'Weighted standing' : 'Plain average, marked estimate: some weights are missing'} ·{' '}
              {rows.filter((row) => row.valueText).length} of {rows.length} graded
            </Text>
            <View style={[styles.bar, { backgroundColor: colors.surfaceRaised }]}>
              <View
                style={{
                  width: `${isStandingHidden ? 0 : standing.percent}%`,
                  height: '100%',
                  backgroundColor: colors.grade,
                }}
              />
            </View>
          </View>
        ) : null}
        <GroupTitle label="All items" />
        {items}
      </>
    );
  }

  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      <ChipBar>
        <Chip label="Censor mode" selected={isCensored} onPress={toggleCensor} />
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
  standing: { padding: 16, gap: 6, borderBottomWidth: 1 },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  name: { flex: 1, minWidth: 0 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4, marginTop: 4 },
});
