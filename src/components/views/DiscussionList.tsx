import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { CourseDiscussionTopic, useCourseDiscussionTopics } from '../../hooks/useDiscussions';
import { useNow } from '../../hooks/useNow';
import { useSavedSetting } from '../../hooks/useSavedSetting';
import { useTheme } from '../../hooks/useTheme';
import { Course } from '../../types/course';
import { timeAgo } from '../../utils/timeAgo';
import { textSizes } from '../../utils/theme';
import CenteredMessage from '../layout/CenteredMessage';
import OfflineNotice from '../layout/OfflineNotice';
import PopupMenu from '../overlays/Menu';
import { Chip, ChipBar } from '../ui/Chip';
import GroupTitle from '../ui/GroupTitle';
import Icon from '../ui/Icon';
import Pill from '../ui/Pill';
import { AnnouncementRowSkeleton } from '../ui/Skeletons';
import TextButton from '../ui/TextButton';

type DiscussionFilter = 'all' | 'unread' | 'required';
const views = ['list', 'forums'] as const;
type DiscussionView = (typeof views)[number];

// The Discussions tab of a course (design: CourseDiscussionsScreen): every topic with its threads, posts and last activity,
// unread ones in bold with a "N new" tag. A topic opens its posts (read only). View ▾ switches between one list, newest
// activity first, and the topics grouped by forum.
export default function DiscussionList({ course }: { course: Course }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const now = useNow();
  const { status, minutesSinceUpdate, items, refresh, isRefreshing } = useCourseDiscussionTopics(course.id);
  const [filter, setFilter] = useState<DiscussionFilter>('all');
  const { value: view, setValue: setView } = useSavedSetting<DiscussionView>('discussionsView', 'list', views);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);

  const shown = items
    .filter(
      (item) =>
        filter === 'all' ||
        (filter === 'unread' && (item.stats?.unread ?? 0) > 0) ||
        (filter === 'required' && item.topic.mustPost),
    )
    .sort((a, b) => (b.stats?.lastPostAt ?? 0) - (a.stats?.lastPostAt ?? 0));

  function row(item: CourseDiscussionTopic) {
    const { topic, stats } = item;
    const unread = stats?.unread ?? 0;
    const detail = stats
      ? [
          `${stats.threads} ${stats.threads === 1 ? 'thread' : 'threads'}`,
          `${stats.posts} ${stats.posts === 1 ? 'post' : 'posts'}`,
          stats.lastPostAt !== undefined ? `last ${timeAgo(stats.lastPostAt, now)}` : 'no posts yet',
        ].join(' · ')
      : 'Loading…';
    return (
      <Pressable
        key={`${topic.forumId}:${topic.id}`}
        accessibilityRole="button"
        onPress={() =>
          navigation.navigate('DiscussionTopic', {
            courseId: course.id,
            forumId: topic.forumId,
            topicId: topic.id,
            title: topic.name,
          })
        }
        style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
      >
        <View style={[styles.icon, { backgroundColor: colors.surfaceRaised }]}>
          <Icon name="forum" size={18} color={colors.muted} />
        </View>
        <View style={styles.body}>
          <Text
            style={{
              color: colors.text,
              fontSize: textSizes.large,
              lineHeight: 21,
              fontWeight: unread ? '700' : '400',
            }}
          >
            {topic.name}
          </Text>
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{detail}</Text>
          {topic.mustPost || topic.isLocked ? (
            <View style={styles.tags}>
              {topic.mustPost ? <Pill tone="due" label="Required to post" /> : null}
              {topic.isLocked ? <Pill icon="lock" label="Closed" /> : null}
            </View>
          ) : null}
        </View>
        {unread > 0 ? (
          <>
            <Pill tone="new" label={`${unread} new`} />
            <View style={[styles.dot, { backgroundColor: colors.accentInk }]} />
          </>
        ) : null}
      </Pressable>
    );
  }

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
    if (items.length === 0) {
      return <CenteredMessage icon="forum" title="No discussions" message="This course has no discussion topics." />;
    }
    if (shown.length === 0) {
      return <CenteredMessage message="Nothing of this kind." />;
    }
    if (view === 'forums') {
      const names = Array.from(new Set(shown.map((item) => item.forumName)));
      return names.map((name) => (
        <View key={name}>
          <GroupTitle label={name} />
          {shown.filter((item) => item.forumName === name).map(row)}
        </View>
      ));
    }
    return shown.map(row);
  }

  const isLive = status === 'ready' || status === 'offline';
  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      {isLive ? (
        <ChipBar trailing={<TextButton small label="View ▾" onPress={() => setIsViewMenuOpen(true)} />}>
          <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Unread" selected={filter === 'unread'} onPress={() => setFilter('unread')} />
          <Chip label="Required to post" selected={filter === 'required'} onPress={() => setFilter('required')} />
        </ChipBar>
      ) : null}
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
          { label: 'One list, newest activity first', checked: view === 'list', onPress: () => void setView('list') },
          { label: 'Grouped by forum', checked: view === 'forums', onPress: () => void setView('forums') },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  icon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, minWidth: 0 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
