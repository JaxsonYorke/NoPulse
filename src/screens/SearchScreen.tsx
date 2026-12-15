import { useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Text from '../components/ui/Text';

import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import { Chip, ChipBar } from '../components/ui/Chip';
import GroupTitle from '../components/ui/GroupTitle';
import Icon from '../components/ui/Icon';
import { readSetting, writeSetting } from '../db/settings';
import { useCoursesData } from '../hooks/useCoursesData';
import { useInboxData } from '../hooks/useInboxData';
import { useTheme } from '../hooks/useTheme';
import { useTodayData } from '../hooks/useTodayData';
import { matchesQuery } from '../utils/matchesQuery';
import { addRecentSearch, parseRecentSearches } from '../utils/recentSearches';
import { textSizes } from '../utils/theme';

// Search over what is already on the phone: courses, announcements from pinned courses, and what is due. Nothing is sent to
// Brightspace (decision: local only). Files, notes and Content topics are not searched yet, so there are no Files or Yours
// chips. Recent searches are kept on the phone (settings key `recentSearches`).
export default function SearchScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'all' | 'courses' | 'work' | 'news'>('all');
  const queryClient = useQueryClient();
  const recentQuery = useQuery({
    queryKey: ['recentSearches'],
    queryFn: async () => parseRecentSearches(await readSetting('recentSearches')),
    staleTime: Infinity,
  });
  const recent = recentQuery.data ?? [];

  async function remember(search: string) {
    const next = addRecentSearch(recent, search);
    queryClient.setQueryData(['recentSearches'], next);
    await writeSetting('recentSearches', JSON.stringify(next));
  }

  async function clearRecent() {
    queryClient.setQueryData(['recentSearches'], []);
    await writeSetting('recentSearches', '[]');
  }

  const { courses } = useCoursesData();
  const { announcements } = useInboxData();
  const { items } = useTodayData();

  const courseResults =
    scope !== 'all' && scope !== 'courses'
      ? []
      : courses.filter((course) => matchesQuery(query, course.name, course.code, course.term));
  const announcementResults =
    scope !== 'all' && scope !== 'news'
      ? []
      : announcements.filter((announcement) =>
          matchesQuery(query, announcement.title, announcement.body, announcement.course.code),
        );
  const dueResults =
    scope !== 'all' && scope !== 'work'
      ? []
      : items.filter((item) => matchesQuery(query, item.title, item.course.code));
  const hasResults = courseResults.length + announcementResults.length + dueResults.length > 0;

  function row(key: string, title: string, subtitle: string, onPress: () => void) {
    return (
      <Pressable
        key={key}
        accessibilityRole="button"
        onPress={onPress}
        style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
      >
        <Text style={{ color: colors.text, fontSize: textSizes.medium }}>{title}</Text>
        <Text numberOfLines={1} style={{ color: colors.muted, fontSize: textSizes.small }}>
          {subtitle}
        </Text>
      </Pressable>
    );
  }

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Search" />
      <View style={[styles.inputWrap, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
        <TextInput
          autoFocus
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => void remember(query)}
          returnKeyType="search"
          placeholder="Search courses, announcements, work"
          placeholderTextColor={colors.muted}
          style={[styles.input, { backgroundColor: colors.surfaceRaised, color: colors.text }]}
        />
      </View>
      <ChipBar>
        {(
          [
            ['all', 'All'],
            ['courses', 'Courses'],
            ['work', 'Work'],
            ['news', 'News'],
          ] as const
        ).map(([value, label]) => (
          <Chip key={value} label={label} selected={scope === value} onPress={() => setScope(value)} />
        ))}
      </ChipBar>
      <ScrollView style={{ backgroundColor: colors.background }} keyboardShouldPersistTaps="handled">
        {query.trim() === '' && recent.length > 0 ? (
          <>
            <GroupTitle label="Recent" />
            {recent.map((search) => (
              <Pressable
                key={search}
                accessibilityRole="button"
                onPress={() => setQuery(search)}
                style={[styles.recentRow, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
              >
                <Icon name="clock" size={20} color={colors.muted} />
                <Text style={{ color: colors.text, fontSize: textSizes.medium }}>{search}</Text>
              </Pressable>
            ))}
            <Text style={[styles.recentNote, { color: colors.muted }]}>
              Searches stay on this phone.{' '}
              <Text style={{ color: colors.accentInk, fontWeight: '700' }} onPress={() => void clearRecent()}>
                Clear recent
              </Text>
            </Text>
          </>
        ) : null}
        {query.trim() === '' && recent.length === 0 ? (
          <CenteredMessage icon="search" title="Search" message="Looks through what is already on this phone." />
        ) : query.trim() !== '' && !hasResults ? (
          <CenteredMessage icon="search" title="No results" message="Nothing on this phone matches." />
        ) : null}
        {courseResults.length > 0 ? <GroupTitle label={`Courses · ${courseResults.length}`} /> : null}
        {courseResults.map((course) =>
          row(`course-${course.id}`, course.name, `${course.code} ${course.term}`.trim(), () =>
            navigation.navigate('Course', { courseId: course.id }),
          ),
        )}
        {announcementResults.length > 0 ? <GroupTitle label={`Announcements · ${announcementResults.length}`} /> : null}
        {announcementResults.map((announcement) =>
          row(
            `news-${announcement.id}`,
            announcement.title,
            `${announcement.course.code} · ${announcement.timeLabel}`,
            () =>
              navigation.navigate('Announcement', {
                title: announcement.title,
                body: announcement.body,
                courseCode: announcement.course.code,
                postedLabel: announcement.timeLabel,
              }),
          ),
        )}
        {dueResults.length > 0 ? <GroupTitle label={`Due · ${dueResults.length}`} /> : null}
        {dueResults.map((item) =>
          row(`due-${item.id}`, item.title, `${item.course.code} · ${item.dueLabel}`, () =>
            navigation.navigate('Course', { courseId: item.course.id }),
          ),
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  inputWrap: { paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  input: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: textSizes.medium },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  recentNote: { padding: 16, fontSize: textSizes.small },
  row: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, gap: 2 },
});
