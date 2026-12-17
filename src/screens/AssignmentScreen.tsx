import { StaticScreenProps } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import Icon from '../components/ui/Icon';
import Pill from '../components/ui/Pill';
import { getAssignmentDetail } from '../repository/assignmentRepository';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

type Props = StaticScreenProps<{
  courseId: string;
  folderId: string;
  title: string;
  dueLabel: string;
  statusLabel: string;
}>;

// One assignment: when it is due, where it stands, the instructor's instructions and the names of attached files. Read only,
// nothing is submitted from the app. Opening the attached files is the file viewer's job (a later step).
export default function AssignmentScreen({ route }: Props) {
  const { colors } = useTheme();
  const { courseId, folderId, title, dueLabel, statusLabel } = route.params;
  const query = useQuery({
    queryKey: ['assignmentDetail', courseId, folderId],
    queryFn: () => getAssignmentDetail(courseId, folderId),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Assignment" />
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <Text style={{ color: colors.text, fontSize: textSizes.large, fontWeight: '700' }}>{title}</Text>
        <View style={styles.meta}>
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
            {dueLabel ? `Due ${dueLabel}` : 'No due date'}
          </Text>
          {statusLabel ? <Pill tone="ok" label={statusLabel} /> : null}
        </View>
        {query.isPending ? <Text style={{ color: colors.muted }}>Loading the instructions…</Text> : null}
        {query.isError ? (
          <CenteredMessage
            title="Could not load the instructions"
            message="Brightspace did not answer."
            buttonLabel="Try again"
            onButtonPress={() => void query.refetch()}
          />
        ) : null}
        {query.data ? (
          <>
            <Text style={[styles.heading, { color: colors.muted }]}>INSTRUCTIONS</Text>
            <Text selectable style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 22 }}>
              {query.data.data.instructions.trim() === ''
                ? 'The instructor gave no written instructions.'
                : query.data.data.instructions}
            </Text>
            {query.data.data.attachmentNames.length > 0 ? (
              <>
                <Text style={[styles.heading, { color: colors.muted }]}>ATTACHED FILES</Text>
                {query.data.data.attachmentNames.map((name) => (
                  <View key={name} style={styles.file}>
                    <Icon name="assignment" size={18} color={colors.muted} />
                    <Text style={{ color: colors.text, fontSize: textSizes.medium, flex: 1 }}>{name}</Text>
                  </View>
                ))}
              </>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { fontSize: textSizes.small, fontWeight: '700', letterSpacing: 0.6, marginTop: 10 },
  file: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
});
