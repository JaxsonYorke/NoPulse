import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useForums, useForumTopics } from '../../hooks/useDiscussions';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { DiscussionForum } from '../../types/discussion';
import { textSizes } from '../../utils/theme';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import { Chip, ChipBar } from '../ui/Chip';
import FileTile from '../ui/FileTile';
import Icon from '../ui/Icon';
import Pill from '../ui/Pill';
import { AnnouncementRowSkeleton } from '../ui/Skeletons';

function ForumBlock({
  course,
  forum,
  isOpen,
  onlyRequired,
  onToggle,
}: {
  course: Course;
  forum: DiscussionForum;
  isOpen: boolean;
  onlyRequired: boolean;
  onToggle: () => void;
}) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, topics } = useForumTopics(course.id, forum.id, isOpen);
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        onPress={onToggle}
        style={[styles.forum, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
      >
        <FileTile kind="chat" />
        <Text style={[styles.forumName, { color: colors.text }]}>{forum.name}</Text>
        {forum.isLocked ? <Icon name="lock" size={14} color={colors.muted} /> : null}
        <View style={{ transform: [{ rotate: isOpen ? '90deg' : '0deg' }] }}>
          <Icon name="forward" size={18} color={colors.muted} />
        </View>
      </Pressable>
      {isOpen && status === 'loading' ? <Text style={[styles.note, { color: colors.muted }]}>Loading…</Text> : null}
      {isOpen && status === 'error' ? (
        <Text style={[styles.note, { color: colors.muted }]}>Could not load these topics.</Text>
      ) : null}
      {isOpen && status !== 'loading' && status !== 'error' && topics.length === 0 ? (
        <Text style={[styles.note, { color: colors.muted }]}>No topics.</Text>
      ) : null}
      {isOpen
        ? topics
            .filter((topic) => !onlyRequired || topic.mustPost)
            .map((topic) => (
              <Pressable
                key={topic.id}
                accessibilityRole="button"
                onPress={() =>
                  navigation.navigate('DiscussionTopic', {
                    courseId: course.id,
                    forumId: forum.id,
                    topicId: topic.id,
                    title: topic.name,
                  })
                }
                style={[styles.topic, { borderTopColor: colors.line }]}
              >
                <Text style={[styles.topicName, { color: colors.text }]}>{topic.name}</Text>
                {topic.mustPost ? <Pill tone="due" label="Required to post" /> : null}
                {topic.isLocked ? <Pill icon="lock" label="Closed" /> : null}
                <Icon name="forward" size={16} color={colors.muted} />
              </Pressable>
            ))
        : null}
    </View>
  );
}

// The Discussions tab of a course: its forums, each opening to its topics. A topic opens its posts (read only).
export default function DiscussionList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const { status, minutesSinceUpdate, forums, refresh, isRefreshing } = useForums(course.id);
  const [onlyRequired, setOnlyRequired] = useState(false);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});

  function renderContent() {
    if (status === 'loading') {
      return [0, 1, 2, 3].map((index) => <AnnouncementRowSkeleton key={index} index={index} />);
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load the discussions"
          message="Brightspace did not answer."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (forums.length === 0) {
      return <CenteredMessage icon="forum" title="No discussions" message="This course has no discussion forums." />;
    }
    return forums.map((forum, index) => (
      <ForumBlock
        key={forum.id}
        course={course}
        forum={forum}
        isOpen={openIds[forum.id] ?? index === 0}
        onlyRequired={onlyRequired}
        onToggle={() => setOpenIds((current) => ({ ...current, [forum.id]: !(current[forum.id] ?? index === 0) }))}
      />
    ));
  }

  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      {status === 'ready' || status === 'offline' ? (
        <ChipBar>
          <Chip label="All" selected={!onlyRequired} onPress={() => setOnlyRequired(false)} />
          <Chip label="Required to post" selected={onlyRequired} onPress={() => setOnlyRequired(true)} />
        </ChipBar>
      ) : null}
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
  forum: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  forumName: { flex: 1, fontSize: textSizes.large, fontWeight: '700' },
  topic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  topicName: { flex: 1, fontSize: textSizes.medium },
  note: { paddingHorizontal: 24, paddingVertical: 10, fontSize: textSizes.small },
});
