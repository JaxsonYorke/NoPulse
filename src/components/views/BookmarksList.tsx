import { useNavigation } from '@react-navigation/native';
import { useMemo } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { brightspaceBaseUrl } from '../../api/brightspaceConfig';
import { useCourseContent } from '../../hooks/useCourseContent';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { ContentModule, ContentTopic } from '../../types/courseContent';
import { textSizes } from '../../utils/theme';
import { topicScreenFor } from '../../utils/topicScreenFor';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import Pill from '../ui/Pill';
import Text from '../ui/Text';

function bookmarked(modules: ContentModule[], where = ''): { topic: ContentTopic; where: string }[] {
  return modules.flatMap((module) => {
    const here = where ? `${where} / ${module.title}` : module.title;
    return [
      ...module.topics.filter((topic) => topic.isBookmarked).map((topic) => ({ topic, where: here })),
      ...bookmarked(module.modules, here),
    ];
  });
}

// The Bookmarks tab: topics bookmarked in Brightspace, read from the table of contents. Read only (a bookmark made on the phone
// would be a Brightspace write, which is not built). No course in the 2026-12-16 check had any bookmark, so this is
// UNVERIFIED against a real bookmark.
export default function BookmarksList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, modules, refresh } = useCourseContent(course);
  const found = useMemo(() => bookmarked(modules), [modules]);

  function open(topic: ContentTopic) {
    if (!topic.url || topic.isLocked) return;
    const url = topic.url.startsWith('/') ? `${brightspaceBaseUrl}${topic.url}` : topic.url;
    if (/^https?:\/\//i.test(url) && !url.startsWith(brightspaceBaseUrl)) {
      void Linking.openURL(url);
      return;
    }
    navigation.navigate(topicScreenFor(url), { url, title: topic.title, courseId: course.id });
  }

  if (status === 'loading') return <CenteredMessage message="Loading" />;
  if (status === 'error') {
    return (
      <CenteredMessage
        title="Could not load"
        message="Brightspace did not answer."
        buttonLabel="Try again"
        onButtonPress={refresh}
      />
    );
  }
  return (
    <ScrollView style={{ backgroundColor: colors.background }}>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      {found.length === 0 ? (
        <CenteredMessage
          icon="pin"
          title="No bookmarks"
          message="Topics you bookmark in Brightspace show here. The app only reads them."
        />
      ) : (
        found.map(({ topic, where }) => (
          <Pressable
            key={topic.id}
            accessibilityRole="button"
            onPress={() => open(topic)}
            style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
          >
            <View style={styles.main}>
              <Text style={{ color: colors.text, fontSize: textSizes.medium }}>{topic.title}</Text>
              <Text numberOfLines={1} style={{ color: colors.muted, fontSize: textSizes.small }}>
                {where}
              </Text>
            </View>
            <Pill label="Brightspace" />
          </Pressable>
        ))
      )}
    </ScrollView>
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
  main: { flex: 1, gap: 2 },
});
