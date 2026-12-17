import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import HiddenValue from '../components/ui/HiddenValue';
import TextButton from '../components/ui/TextButton';
import { useCensorMode } from '../hooks/useCensorMode';
import { useGradesData } from '../hooks/useGradesData';
import { useTheme } from '../hooks/useTheme';
import { gradePointAverage, stepLetter } from '../utils/gradePoints';
import { letterGrade } from '../utils/letterGrade';
import { textSizes } from '../utils/theme';

const creditChoices = [3, 4, 6];

// Opened from the Grades screen. This term's grade point average from the standing of each current course, with a what-if:
// change a letter and watch the number move. Credit hours are not in Brightspace, so each course starts at 3 and can be
// changed. NOT built yet: past terms and the cumulative GPA (they need the person to type in finished terms), and saving
// credit hours. Nothing here is saved.
export default function GpaScreen() {
  const { colors } = useTheme();
  const { gradeCourses, status } = useGradesData();
  const { isCensored } = useCensorMode();
  const [whatIf, setWhatIf] = useState<Record<string, string>>({});
  const [credits, setCredits] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState(false);

  const rows = gradeCourses.map((gradeCourse) => {
    const actual = letterGrade(gradeCourse.percent);
    return {
      id: gradeCourse.course.id,
      code: gradeCourse.course.code,
      name: gradeCourse.course.name,
      percent: gradeCourse.percent,
      isEstimate: !gradeCourse.isWeighted,
      actual,
      letter: whatIf[gradeCourse.course.id] ?? actual,
      credit: credits[gradeCourse.course.id] ?? 3,
    };
  });
  const average = gradePointAverage(rows);
  const isHidden = isCensored && !revealed;
  const hasChange = Object.keys(whatIf).length > 0;

  function change(id: string, current: string, direction: 1 | -1) {
    setWhatIf((state) => ({ ...state, [id]: stepLetter(current, direction) }));
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="GPA" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        {status === 'loading' ? (
          <CenteredMessage title="Working it out" message="Reading your grades." />
        ) : rows.length === 0 ? (
          <CenteredMessage
            icon="grades"
            title="No grades yet"
            message="A GPA needs at least one current course with a mark."
          />
        ) : (
          <>
            <View style={[styles.top, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>This term, as it stands</Text>
              <HiddenValue
                isHidden={isHidden}
                onReveal={() => setRevealed(true)}
                style={{ color: colors.text, fontSize: 40, fontWeight: '800' }}
              >
                {average === null ? '—' : average.toFixed(2)}
              </HiddenValue>
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
                {rows.reduce((sum, row) => sum + row.credit, 0)} credit hours
              </Text>
            </View>
            {rows.map((row) => (
              <View
                key={row.id}
                style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700' }}>{row.code}</Text>
                  <Text numberOfLines={1} style={{ color: colors.muted, fontSize: textSizes.small }}>
                    {row.name} · {isHidden ? '•••' : `${row.percent}%`}
                    {row.isEstimate ? ' estimate' : ''}
                  </Text>
                </View>
                <View style={styles.step}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Lower the letter"
                    onPress={() => change(row.id, row.letter, 1)}
                  >
                    <Text style={[styles.stepButton, { color: colors.text, backgroundColor: colors.surfaceRaised }]}>
                      −
                    </Text>
                  </Pressable>
                  <Text
                    style={{
                      color: row.letter !== row.actual ? colors.accentInk : colors.text,
                      fontSize: textSizes.large,
                      fontWeight: '800',
                      minWidth: 34,
                      textAlign: 'center',
                    }}
                  >
                    {isHidden ? '•••' : row.letter}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Raise the letter"
                    onPress={() => change(row.id, row.letter, -1)}
                  >
                    <Text style={[styles.stepButton, { color: colors.text, backgroundColor: colors.surfaceRaised }]}>
                      +
                    </Text>
                  </Pressable>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Credit hours"
                  onPress={() =>
                    setCredits((state) => ({
                      ...state,
                      [row.id]: creditChoices[(creditChoices.indexOf(row.credit) + 1) % creditChoices.length],
                    }))
                  }
                >
                  <Text style={[styles.credit, { color: colors.text, backgroundColor: colors.surfaceRaised }]}>
                    {row.credit} cr
                  </Text>
                </Pressable>
              </View>
            ))}
            {hasChange ? (
              <View style={styles.reset}>
                <TextButton small label="Reset what-if" onPress={() => setWhatIf({})} />
              </View>
            ) : null}
            <Text style={[styles.note, { color: colors.muted }]}>
              Tap − and + to try another letter and watch the number change. Nothing is saved. Credit hours are not in
              Brightspace, so each course starts at 3; tap to change it (3, 4 or 6). Points: A+ 4.3, A 4.0, A- 3.7 down
              to D 1.0 and F 0. Past terms and the cumulative GPA are not built yet. The scale has not been checked
              against the registrar&apos;s page.
            </Text>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', paddingVertical: 20, gap: 4, borderBottomWidth: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 18,
    fontWeight: '700',
    overflow: 'hidden',
  },
  credit: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    fontSize: textSizes.small,
    fontWeight: '700',
    overflow: 'hidden',
  },
  reset: { alignItems: 'flex-end', paddingHorizontal: 12 },
  note: { padding: 16, fontSize: textSizes.small, lineHeight: 17 },
});
