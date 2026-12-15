import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useCensorMode } from '../../hooks/useCensorMode';
import { useCourseGrades } from '../../hooks/useCourseGrades';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { textSizes } from '../../utils/theme';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import { Chip, ChipBar } from '../ui/Chip';
import HiddenValue from '../ui/HiddenValue';
import Pill from '../ui/Pill';
import { AnnouncementRowSkeleton } from '../ui/Skeletons';

// The Grades tab of a course: each grade item with its weight and the student's value. Censor mode hides the values until tapped.
export default function GradesList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const { status, minutesSinceUpdate, rows, refresh, isRefreshing } = useCourseGrades(course);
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
    return rows.map((row) => (
      <View key={row.id} style={[styles.row, { borderBottomColor: colors.line, backgroundColor: colors.surface }]}>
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
      </View>
    ));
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
