import { useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useCensorMode } from '../../hooks/useCensorMode';
import { useCourseGrades } from '../../hooks/useCourseGrades';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { useSavedSetting } from '../../hooks/useSavedSetting';
import { CourseGradeRow } from '../../utils/buildCourseGrades';
import { letterGrade } from '../../utils/letterGrade';
import { textSizes } from '../../utils/theme';
import { defaultTarget, TargetLetter, targetLetters, whatDoINeed } from '../../utils/whatDoINeed';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import PopupMenu from '../overlays/Menu';
import { Chip, ChipBar } from '../ui/Chip';
import SegmentedControl from '../ui/SegmentedControl';
import TextButton from '../ui/TextButton';
import GroupTitle from '../ui/GroupTitle';
import HiddenValue from '../ui/HiddenValue';
import Icon from '../ui/Icon';
import Pill from '../ui/Pill';
import { AnnouncementRowSkeleton } from '../ui/Skeletons';

const gradeViews = ['kind', 'order'] as const;
type GradeView = (typeof gradeViews)[number];
const kindOrder = ['Assignments', 'Quizzes', 'Exams', 'Other'] as const;

// Brightspace's grade items have no type the student can read, so the kind comes from the words in the name.
function kindOf(name: string): (typeof kindOrder)[number] {
  if (/quiz/i.test(name)) return 'Quizzes';
  if (/exam|midterm|\btest\b/i.test(name)) return 'Exams';
  if (/assign|lab|project|report|homework|essay|paper|presentation/i.test(name)) return 'Assignments';
  return 'Other';
}

// The Grades tab of a course: each grade item with its weight and the student's value. Censor mode hides the values until tapped.
export default function GradesList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, rows, standing, assignments, schemes, selectScheme, refresh, isRefreshing } =
    useCourseGrades(course);
  const { isCensored, setCensored } = useCensorMode();
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const { value: view, setValue: setView } = useSavedSetting<GradeView>('courseGradesView', 'kind', gradeViews);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
  const [chosenTarget, setChosenTarget] = useState<TargetLetter | null>(null);
  const target = chosenTarget ?? defaultTarget(standing?.percent ?? 0);
  // Only with a weight on every item that adds up to 100%.
  const need = useMemo(() => {
    const counted = rows.filter((row) => !row.isDropped);
    if (!standing || !standing.isWeighted || counted.length === 0 || counted.some((row) => row.weight === null))
      return null;
    const totalWeight = counted.reduce((sum, row) => sum + (row.weight ?? 0), 0);
    // The listed weights must add up to the whole course, or "the remaining share" would be a guess.
    if (Math.abs(totalWeight - 100) > 1) return null;
    const graded = standing.items.filter((item) => item.weight !== null && item.outOf > 0);
    return whatDoINeed(
      graded.map((item) => ({ weight: item.weight as number, percent: (item.score / item.outOf) * 100 })),
      totalWeight,
      target,
    );
  }, [standing, rows, target]);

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
    const items = (list: CourseGradeRow[]) =>
      list.map((row) => {
        const assignment = assignments[row.id];
        const letter = row.givenLetter ?? (row.percent !== null ? letterGrade(row.percent) : undefined);
        const isRowHidden = isCensored && !revealedIds[row.id];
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
              {row.hasFeedback ? (
                <View style={styles.meta}>
                  <Pill tone="new" icon="check" label="Feedback" />
                </View>
              ) : null}
            </View>
            <Pill label={row.isDropped ? 'Not counted' : row.weight !== null ? `${row.weight}%` : 'No weight'} />
            {row.valueText ? (
              <HiddenValue
                isHidden={isRowHidden}
                onReveal={() => setRevealedIds((current) => ({ ...current, [row.id]: true }))}
                style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700' }}
              >
                {row.scoreText
                  ? `${row.scoreText}${row.percent !== null ? `  ${row.percent}% · ${letter}` : ''}`
                  : row.valueText}
              </HiddenValue>
            ) : (
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>Not graded</Text>
            )}
            {assignment ? <Icon name="forward" size={16} color={colors.muted} /> : null}
          </Pressable>
        );
      });
    const groups =
      view === 'kind'
        ? kindOrder
            .map((kind) => ({ kind, list: rows.filter((row) => kindOf(row.name) === kind) }))
            .filter((group) => group.list.length > 0)
        : [{ kind: 'All items', list: rows }];
    return (
      <>
        {standing ? (
          <View style={[styles.standing, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
            <View style={styles.headline}>
              <HiddenValue
                isHidden={isStandingHidden}
                onReveal={() => setRevealedIds((current) => ({ ...current, standing: true }))}
                style={{ color: colors.text, fontSize: 34, fontWeight: '800' }}
              >
                {`${standing.percent}%`}
              </HiddenValue>
              {isStandingHidden ? null : (
                <Text style={{ color: colors.accentInk, fontSize: textSizes.large, fontWeight: '700' }}>
                  {letterGrade(standing.percent)}
                </Text>
              )}
            </View>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              {standing.schemeName ? `Scheme: ${standing.schemeName} · ` : ''}
              {standing.isWeighted
                ? 'Weighted standing'
                : 'Plain average, marked estimate: some weights are missing'} ·{' '}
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
        {need ? (
          <>
            <GroupTitle label="What do I need?" />
            <View style={[styles.need, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
              <SegmentedControl
                isFull
                options={targetLetters.map((letter) => ({ value: letter, label: letter }))}
                selected={target}
                onChange={setChosenTarget}
              />
              <HiddenValue
                isHidden={isStandingHidden}
                onReveal={() => setRevealedIds((current) => ({ ...current, standing: true }))}
                style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 21 }}
              >
                {need.neededPercent <= 0
                  ? `You already have enough for ${target}, even with 0% on the rest.`
                  : need.neededPercent > 100
                    ? `${target} is out of reach: it would take ${need.neededPercent}% on the remaining ${need.remainingWeight}% of the course.`
                    : `You need about ${need.neededPercent}% on the remaining ${need.remainingWeight}% of the course for ${target}.`}
              </HiddenValue>
            </View>
          </>
        ) : null}
        {groups.map((group) => (
          <View key={group.kind}>
            <GroupTitle label={group.kind} />
            {items(group.list)}
          </View>
        ))}
      </>
    );
  }

  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      {schemes ? (
        <ChipBar
          trailing={
            <TextButton
              small
              label="Edit"
              onPress={() => navigation.navigate('GradeScheme', { courseId: course.id })}
            />
          }
        >
          {schemes.schemes.map((scheme) => (
            <Chip
              key={scheme.id}
              label={scheme.name || 'Scheme'}
              selected={scheme.id === schemes.selectedId}
              onPress={() => selectScheme(scheme.id)}
            />
          ))}
        </ChipBar>
      ) : (
        <View style={[styles.setup, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
          <Text style={{ color: colors.muted, fontSize: textSizes.small, flex: 1 }}>
            Weights come from Brightspace. Use the syllabus?
          </Text>
          <TextButton
            small
            label="Set up scheme"
            onPress={() => navigation.navigate('GradeScheme', { courseId: course.id })}
          />
        </View>
      )}
      <ChipBar trailing={<TextButton small label="View ▾" onPress={() => setIsViewMenuOpen(true)} />}>
        <Chip label="Censor mode" selected={isCensored} onPress={toggleCensor} />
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
          { label: 'Grouped by kind of work', checked: view === 'kind', onPress: () => void setView('kind') },
          { label: 'In course order', checked: view === 'order', onPress: () => void setView('order') },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  standing: { padding: 16, gap: 6, borderBottomWidth: 1 },
  headline: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  setup: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, borderBottomWidth: 1 },
  need: { padding: 16, gap: 12, borderBottomWidth: 1 },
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
