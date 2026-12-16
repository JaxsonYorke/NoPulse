import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import GroupTitle from '../components/ui/GroupTitle';
import PrimaryButton from '../components/ui/PrimaryButton';
import { useCoursesData } from '../hooks/useCoursesData';
import { useTheme } from '../hooks/useTheme';
import { CourseDataCheck, checkCourseData } from '../repository/dataCheckRepository';
import { textSizes } from '../utils/theme';

// DEBUG ONLY (About, debug mode). Reads every current course's dates from Brightspace, one course at a time through the request
// queue, and lists what is blank or unusual. Read only; nothing is saved or sent.
export default function DataCheckScreen() {
  const { colors } = useTheme();
  const { courses } = useCoursesData();
  const current = courses.filter((course) => course.canOpen && !course.isPast);
  const [results, setResults] = useState<CourseDataCheck[]>([]);
  const [status, setStatus] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  async function run() {
    setIsRunning(true);
    setResults([]);
    for (const [index, course] of current.entries()) {
      setStatus(`Reading ${course.code} (${index + 1} of ${current.length})…`);
      try {
        const result = await checkCourseData(course);
        setResults((previous) => [...previous, result]);
      } catch (error) {
        setResults((previous) => [
          ...previous,
          { courseCode: course.code, lines: [`Could not read: ${error instanceof Error ? error.message : 'unknown'}`] },
        ]);
      }
    }
    setStatus('Done.');
    setIsRunning(false);
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Data check (debug)" />
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
          Reads dates and completion fields for the {current.length} current courses. Read only, nothing is saved or
          sent. It makes about five requests per course.
        </Text>
        <PrimaryButton label={isRunning ? 'Reading…' : 'Run the check'} onPress={() => void run()} />
        {status ? <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{status}</Text> : null}
        {results.map((result) => (
          <View key={result.courseCode}>
            <GroupTitle label={result.courseCode} />
            {result.lines.map((line) => (
              <Text key={line} style={[styles.line, { color: colors.text }]}>
                {line}
              </Text>
            ))}
          </View>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10, paddingBottom: 48 },
  line: { fontSize: textSizes.small, lineHeight: 19, paddingVertical: 3 },
});
