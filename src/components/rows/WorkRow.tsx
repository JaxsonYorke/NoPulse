import { useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';
import { WorkItem, WorkStatus } from '../../utils/buildWorkItems';
import { textSizes } from '../../utils/theme';
import FileTile from '../ui/FileTile';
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
  const navigation = useNavigation();
  const pill = statusPills[item.status];
  const feedbackRef = useFeedbackTarget(item.type === 'quiz' ? 'A quiz row' : 'An assignment row');
  // Only assignments open (a quiz's questions and attempts are not readable by a student). The id is assignment:{course}:{folder}.
  const [kind, courseId, folderId] = item.id.split(':');
  const canOpen = kind === 'assignment' && !!courseId && !!folderId;
  const statusLabel = pill
    ? item.submittedDate && item.status === 'submitted'
      ? `Submitted ${item.submittedDate}`
      : pill.label
    : '';
  return (
    <Pressable
      ref={feedbackRef}
      disabled={!canOpen}
      accessibilityRole={canOpen ? 'button' : undefined}
      onPress={() =>
        navigation.navigate('Assignment', {
          courseId,
          folderId,
          title: item.title,
          dueLabel: item.dueLabel,
          statusLabel,
        })
      }
      style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
    >
      <FileTile kind={item.type === 'quiz' ? 'quiz' : 'task'} />
      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
        <Text
          style={{
            color: item.status === 'overdue' ? colors.danger : colors.muted,
            fontSize: textSizes.small,
            marginTop: 2,
          }}
        >
          {item.dueLabel ? `Due ${item.dueLabel}` : 'No due date'}
        </Text>
        <View style={styles.meta}>
          {pill ? <Pill tone={pill.tone} icon={pill.tone === 'ok' ? 'check' : undefined} label={statusLabel} /> : null}
          {item.opensDate ? <Pill icon="lock" label={`Opens ${item.opensDate}`} /> : null}
          {item.timeLimitMinutes ? <Pill icon="clock" label={`${item.timeLimitMinutes} min`} /> : null}
          {item.attemptsAllowed ? (
            <Pill label={`${item.attemptsAllowed} ${item.attemptsAllowed === 1 ? 'attempt' : 'attempts'}`} />
          ) : null}
          {item.hasFeedback ? <Pill label="Feedback" /> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  body: { flex: 1, minWidth: 0 },
  title: { fontSize: textSizes.large, lineHeight: 21 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 4, marginTop: 6 },
});
