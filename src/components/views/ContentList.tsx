import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { brightspaceBaseUrl } from '../../api/brightspaceConfig';
import { useCourseContent } from '../../hooks/useCourseContent';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { ContentModule, ContentTopic } from '../../types/courseContent';
import { formatHalifaxShortDate } from '../../utils/halifaxTime';
import { textSizes } from '../../utils/theme';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import Icon from '../ui/Icon';
import Pill from '../ui/Pill';
import { AnnouncementRowSkeleton } from '../ui/Skeletons';

// The Content tab of a course: modules that open in place, with the topics inside them. Modules inside modules nest.
// A topic on Brightspace opens in the topic viewer; a link to another site opens in the phone's browser.
function openTopic(topic: ContentTopic, open: (url: string, title: string) => void) {
  if (!topic.url || topic.isLocked) return;
  if (/^https?:\/\//i.test(topic.url) && !topic.url.startsWith(brightspaceBaseUrl)) {
    void Linking.openURL(topic.url);
    return;
  }
  open(topic.url.startsWith('/') ? `${brightspaceBaseUrl}${topic.url}` : topic.url, topic.title);
}

export default function ContentList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, modules, refresh, isRefreshing } = useCourseContent(course);
  // Modules the person opened or closed. One they have not touched is open only if it is the first at the top.
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  function renderTopic(topic: ContentTopic) {
    return (
      <Pressable
        key={topic.id}
        accessibilityRole="button"
        onPress={() => openTopic(topic, (url, title) => navigation.navigate('TopicViewer', { url, title }))}
        style={[styles.topic, { borderTopColor: colors.line }]}
      >
        <View style={[styles.dot, { backgroundColor: topic.isUnread ? colors.accent : 'transparent' }]} />
        <Text style={[styles.topicTitle, { color: colors.text }]}>{topic.title}</Text>
        {topic.isLocked ? <Icon name="lock" size={14} color={colors.muted} /> : null}
        {topic.isBookmarked ? <Icon name="pin" size={14} color={colors.accentInk} filled /> : null}
        {topic.endsAt !== undefined ? (
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{formatHalifaxShortDate(topic.endsAt)}</Text>
        ) : null}
      </Pressable>
    );
  }

  function renderModule(module: ContentModule, depth: number, isFirstAtTop: boolean) {
    const isOpen = openIds[module.id] ?? isFirstAtTop;
    return (
      <View key={module.id}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          onPress={() => setOpenIds((current) => ({ ...current, [module.id]: !isOpen }))}
          style={[
            styles.module,
            { backgroundColor: colors.surface, borderBottomColor: colors.line, paddingLeft: 16 + depth * 16 },
          ]}
        >
          <Text style={[styles.moduleTitle, { color: colors.text }]}>{module.title}</Text>
          {module.unreadCount > 0 ? <Pill tone="new" label={`${module.unreadCount} new`} /> : null}
          <View style={{ transform: [{ rotate: isOpen ? '90deg' : '0deg' }] }}>
            <Icon name="forward" size={18} color={colors.muted} />
          </View>
        </Pressable>
        {isOpen ? (
          <View style={{ paddingLeft: depth * 16 }}>
            {module.topics.map(renderTopic)}
            {module.modules.map((inner) => renderModule(inner, depth + 1, false))}
          </View>
        ) : null}
      </View>
    );
  }

  function renderContent() {
    if (status === 'loading') {
      return [0, 1, 2, 3, 4].map((index) => <AnnouncementRowSkeleton key={index} index={index} />);
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load the content"
          message="Brightspace did not answer."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (modules.length === 0) {
      return <CenteredMessage icon="courses" title="No content" message="This course has no content yet." />;
    }
    return modules.map((module, index) => renderModule(module, 0, index === 0));
  }

  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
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
  module: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  moduleTitle: { flex: 1, fontSize: textSizes.large, fontWeight: '700' },
  topic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  topicTitle: { flex: 1, fontSize: textSizes.medium },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
