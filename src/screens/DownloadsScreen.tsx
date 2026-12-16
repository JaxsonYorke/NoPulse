import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import SettingsRow from '../components/rows/SettingsRow';
import GroupTitle from '../components/ui/GroupTitle';
import TextButton from '../components/ui/TextButton';
import { formatBytes, listStoredCourses, removeStoredCourse } from '../files/storedFiles';
import { useCourses } from '../hooks/useCourses';
import { useSavedSetting } from '../hooks/useSavedSetting';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

const openChoices = ['ask', 'app', 'phone'] as const;
const openChoiceRows: { value: (typeof openChoices)[number]; label: string; description: string }[] = [
  {
    value: 'ask',
    label: 'Ask me the first time',
    description: 'A question appears when you first download or open a file.',
  },
  {
    value: 'app',
    label: 'View in the app only',
    description: 'Files stay inside NoPulse. Other apps cannot see them, and removing the app removes them.',
  },
  {
    value: 'phone',
    label: 'Save to my phone',
    description: "Files go to the phone's Downloads folder, so other apps can open them.",
  },
];

// Pushed from Profile (design: DownloadsScreen). Not built yet: the first-time question and Save to my phone (the choice is
// saved, files are kept in the app either way), Only on Wi-Fi and Download new files by themselves.
export default function DownloadsScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { value: openChoice, setValue: setOpenChoice } = useSavedSetting('downloadsOpenChoice', 'app', openChoices);
  const stored = useQuery({ queryKey: ['storedFiles'], queryFn: listStoredCourses, staleTime: 0 });
  const courses = useCourses().data?.data ?? [];
  const folders = stored.data ?? [];
  const totalBytes = folders.reduce((sum, folder) => sum + folder.bytes, 0);
  const totalFiles = folders.reduce((sum, folder) => sum + folder.fileCount, 0);

  function remove(courseId: string) {
    removeStoredCourse(courseId);
    void queryClient.invalidateQueries({ queryKey: ['storedFiles'] });
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Downloads" />
      <ScrollView style={{ backgroundColor: colors.background }}>
        <GroupTitle label="When I open a file" />
        {openChoiceRows.map((choice) => (
          <SettingsRow
            key={choice.value}
            label={choice.label}
            subLabel={choice.description}
            isSelected={openChoice === choice.value}
            onPress={() => void setOpenChoice(choice.value)}
          />
        ))}
        <GroupTitle label="On this phone" />
        <View style={[styles.summary, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
          <Text style={{ color: colors.text, fontSize: textSizes.large, fontWeight: '600' }}>Used by NoPulse</Text>
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
            {totalFiles === 0
              ? 'Nothing downloaded'
              : `${totalFiles} ${totalFiles === 1 ? 'file' : 'files'} · ${formatBytes(totalBytes)}`}
          </Text>
        </View>
        {folders.map((folder) => {
          const course = courses.find((candidate) => candidate.id === folder.courseId);
          return (
            <View
              key={folder.courseId}
              style={[styles.folder, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700' }}>
                  {course?.code || course?.name || `Course ${folder.courseId}`}
                </Text>
                <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
                  {folder.fileCount} {folder.fileCount === 1 ? 'file' : 'files'} · {formatBytes(folder.bytes)}
                </Text>
              </View>
              <TextButton small label="Remove" onPress={() => remove(folder.courseId)} />
            </View>
          );
        })}
        <View style={{ height: 16 }} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  summary: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  folder: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
});
