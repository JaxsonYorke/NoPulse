import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { WorkItem, WorkStatus } from '../../utils/buildWorkItems';
import { textSizes } from '../../utils/theme';
import Icon from '../ui/Icon';
import Pill from '../ui/Pill';

const statusPills: Record<WorkStatus, { label: string; tone: 'due' | 'ok' | 'plain' } | null> = {
  todo: { label: 'To do', tone: 'due' },
  overdue: { label: 'Overdue', tone: 'due' },
  submitted: { label: 'Submitted', tone: 'ok' },
  graded: { label: 'Graded', tone: 'ok' },
  done: { label: 'Done on this phone', tone: 'ok' },
  none: null,
};

// One assignment or quiz of a course: its title, when it is due, and where it stands.
export default function WorkRow({ item }: { item: WorkItem }) {
  const { colors } = useTheme();
  const pill = statusPills[item.status];
  return (
    <View style={[styles.row, { borderBottomColor: colors.line }]}>
      <Icon name={item.type === 'quiz' ? 'quiz' : 'assignment'} size={20} color={colors.muted} />
      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
        <View style={styles.meta}>
          <Text style={{ color: item.status === 'overdue' ? colors.danger : colors.muted, fontSize: textSizes.small }}>
            {item.dueLabel ? `Due ${item.dueLabel}` : 'No due date'}
          </Text>
          {pill ? (
            <Pill
              tone={pill.tone}
              icon={pill.tone === 'ok' ? 'check' : undefined}
              label={item.submittedDate && item.status === 'submitted' ? `Submitted ${item.submittedDate}` : pill.label}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  body: { flex: 1, minWidth: 0 },
  title: { fontSize: textSizes.large, lineHeight: 21 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4, marginTop: 4 },
});
