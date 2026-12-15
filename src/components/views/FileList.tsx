import { useNavigation } from '@react-navigation/native';
import { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { brightspaceBaseUrl } from '../../api/brightspaceConfig';
import { useCourseContent } from '../../hooks/useCourseContent';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { listCourseFiles } from '../../utils/listCourseFiles';
import { textSizes } from '../../utils/theme';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import Icon from '../ui/Icon';
import Pill from '../ui/Pill';
import { AnnouncementRowSkeleton } from '../ui/Skeletons';

// The Files tab of a course: every file found in its Content, in one list. Opening one hands it to the topic viewer, and
// Android's web view starts a download for a file it cannot show (a real viewer is a later step).
export default function FileList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, modules, refresh, isRefreshing } = useCourseContent(course);
  const files = useMemo(() => listCourseFiles(modules), [modules]);

  function renderContent() {
    if (status === 'loading') return [0, 1, 2, 3].map((index) => <AnnouncementRowSkeleton key={index} index={index} />);
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load the files"
          message="Brightspace did not answer."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (files.length === 0) {
      return (
        <CenteredMessage icon="assignment" title="No files" message="No files were found in this course's content." />
      );
    }
    return files.map((file) => (
      <Pressable
        key={file.id}
        accessibilityRole="button"
        onPress={() =>
          navigation.navigate('TopicViewer', {
            url: file.url.startsWith('/') ? `${brightspaceBaseUrl}${file.url}` : file.url,
            title: file.name,
          })
        }
        style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
      >
        <Icon name="assignment" size={20} color={colors.muted} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontSize: textSizes.medium }}>{file.name}</Text>
          <Text numberOfLines={1} style={{ color: colors.muted, fontSize: textSizes.small }}>
            {file.folder}
          </Text>
        </View>
        <Pill label={file.extension.toUpperCase()} />
      </Pressable>
    ));
  }

  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
      >
        {renderContent()}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
});
