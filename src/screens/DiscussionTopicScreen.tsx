import { StaticScreenProps } from '@react-navigation/native';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

import CenteredMessage from '../components/layout/CenteredMessage';
import OfflineNotice from '../components/layout/OfflineNotice';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import { AnnouncementRowSkeleton } from '../components/ui/Skeletons';
import { useTopicPosts } from '../hooks/useDiscussions';
import { useTheme } from '../hooks/useTheme';
import { formatHalifaxShortDate } from '../utils/halifaxTime';
import { textSizes } from '../utils/theme';

type Props = StaticScreenProps<{ courseId: string; forumId: string; topicId: string; title: string }>;

// One discussion topic: its posts in reading order, replies indented. Read only. Opening it does not mark anything read in
// Brightspace (that write is untested and needs the owner's yes, decision 0030). Author names stay on the phone.
export default function DiscussionTopicScreen({ route }: Props) {
  const { colors } = useTheme();
  const { courseId, forumId, topicId, title } = route.params;
  const { status, minutesSinceUpdate, posts, refresh, isRefreshing } = useTopicPosts(courseId, forumId, topicId);

  function renderContent() {
    if (status === 'loading') return [0, 1, 2].map((index) => <AnnouncementRowSkeleton key={index} index={index} />);
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load the posts"
          message="Brightspace did not answer."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (posts.length === 0) {
      return <CenteredMessage icon="forum" title="No posts" message="Nobody has posted in this topic yet." />;
    }
    return posts.map((post) => (
      <View
        key={post.id}
        style={[
          styles.post,
          { backgroundColor: colors.surface, borderBottomColor: colors.line, marginLeft: Math.min(post.depth, 4) * 16 },
          post.depth > 0 && { borderLeftColor: colors.line, borderLeftWidth: 2 },
        ]}
      >
        <View style={styles.head}>
          {!post.isRead ? <View style={[styles.dot, { backgroundColor: colors.accent }]} /> : null}
          <Text style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700', flex: 1 }}>
            {post.author}
          </Text>
          {post.postedAt !== undefined ? (
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              {formatHalifaxShortDate(post.postedAt)}
            </Text>
          ) : null}
        </View>
        <Text style={{ color: colors.text, fontSize: textSizes.medium, lineHeight: 21 }}>{post.text}</Text>
      </View>
    ));
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title={title} />
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      {status === 'ready' || status === 'offline' ? (
        <Text
          style={[
            styles.summary,
            { color: colors.muted, backgroundColor: colors.surface, borderBottomColor: colors.line },
          ]}
        >
          {posts.length} {posts.length === 1 ? 'post' : 'posts'}
          {posts.some((post) => !post.isRead) ? ` · ${posts.filter((post) => !post.isRead).length} unread` : ''}
        </Text>
      ) : null}
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={refresh} />}
      >
        {renderContent()}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  summary: { paddingHorizontal: 16, paddingVertical: 8, fontSize: textSizes.small, borderBottomWidth: 1 },
  post: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
