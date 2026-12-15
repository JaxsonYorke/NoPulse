import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { ReactNode, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useCourseContent } from '../../hooks/useCourseContent';
import { useCourseWork } from '../../hooks/useCourseWork';
import { useInboxData } from '../../hooks/useInboxData';
import { useTheme } from '../../hooks/useTheme';
import { getInstructors } from '../../repository/instructorRepository';
import { getCourseGrades } from '../../repository/gradesRepository';
import { Course } from '../../types/course';
import { buildGradeCourse } from '../../utils/buildGradeCourse';
import { textSizes } from '../../utils/theme';
import Icon, { IconName } from '../ui/Icon';
import Pill from '../ui/Pill';
import TextButton from '../ui/TextButton';

type OverviewListProps = { course: Course; onSeeAll: (tab: 'Content' | 'News' | 'Work' | 'Grades') => void };

// The Overview tab of a course: a few cards made from the data of the other tabs (announcements, what is due, new content, the
// standing). A card with nothing to show is left out. The design also has Instructors, Course links and Recent files, which
// need the class list (the app does not read it), the course links and the file list; they are not built.
export default function OverviewList({ course, onSeeAll }: OverviewListProps) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const inbox = useInboxData(course.id);
  const work = useCourseWork(course);
  const content = useCourseContent(course);
  const gradesQuery = useQuery({
    queryKey: ['courseGrades', course.id],
    queryFn: () => getCourseGrades(course),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const instructorsQuery = useQuery({
    queryKey: ['instructors', course.id],
    queryFn: () => getInstructors(course.id),
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
  const instructors = instructorsQuery.data?.data ?? [];
  const standing = useMemo(
    () =>
      gradesQuery.data ? buildGradeCourse(course, gradesQuery.data.data.objects, gradesQuery.data.data.values) : null,
    [course, gradesQuery.data],
  );

  const latestNews = inbox.announcements.slice(0, 3);
  const dueSoon = work.items.filter((item) => item.group === 'Overdue' || item.group === 'Coming up').slice(0, 4);
  const newTopics = content.modules.reduce((sum, module) => sum + module.unreadCount, 0);
  const isLoading = inbox.status === 'loading' && work.status === 'loading' && content.status === 'loading';

  function card(title: string, icon: IconName, seeAll: 'Content' | 'News' | 'Work' | 'Grades', body: ReactNode) {
    return (
      <View key={title} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <View style={styles.cardHead}>
          <Icon name={icon} size={18} color={colors.muted} />
          <Text style={[styles.cardTitle, { color: colors.text }]}>{title}</Text>
          <TextButton small label="See all" onPress={() => onSeeAll(seeAll)} />
        </View>
        {body}
      </View>
    );
  }

  const cards: ReactNode[] = [];
  if (latestNews.length > 0) {
    cards.push(
      card(
        'Announcements',
        'news',
        'News',
        latestNews.map((announcement) => (
          <Pressable
            key={announcement.id}
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate('Announcement', {
                title: announcement.title,
                body: announcement.body,
                courseCode: announcement.course.code,
                postedLabel: announcement.timeLabel,
              })
            }
            style={[styles.row, { borderTopColor: colors.line }]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: colors.text,
                  fontSize: textSizes.medium,
                  fontWeight: announcement.isUnread ? '700' : '400',
                }}
              >
                {announcement.title}
              </Text>
              <Text numberOfLines={1} style={{ color: colors.muted, fontSize: textSizes.small }}>
                {announcement.preview}
              </Text>
            </View>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{announcement.timeLabel}</Text>
          </Pressable>
        )),
      ),
    );
  }
  if (dueSoon.length > 0) {
    cards.push(
      card(
        'Due soon',
        'clock',
        'Work',
        dueSoon.map((item) => (
          <View key={item.id} style={[styles.row, { borderTopColor: colors.line }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: textSizes.medium }}>{item.title}</Text>
              <Text
                style={{ color: item.status === 'overdue' ? colors.danger : colors.muted, fontSize: textSizes.small }}
              >
                {item.dueLabel ? `Due ${item.dueLabel}` : 'No due date'}
              </Text>
            </View>
            {item.status === 'overdue' ? <Pill tone="due" label="Overdue" /> : null}
          </View>
        )),
      ),
    );
  }
  if (newTopics > 0) {
    cards.push(
      card(
        'New in Content',
        'news',
        'Content',
        <View style={[styles.row, { borderTopColor: colors.line }]}>
          <Text style={{ color: colors.text, fontSize: textSizes.medium }}>
            {newTopics} new {newTopics === 1 ? 'topic' : 'topics'} you have not opened
          </Text>
        </View>,
      ),
    );
  }
  if (standing) {
    cards.push(
      card(
        'Grades',
        'grades',
        'Grades',
        <View style={[styles.row, { borderTopColor: colors.line }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: textSizes.large, fontWeight: '800' }}>
              {standing.percent}%{standing.isWeighted ? ' weighted' : ' estimate'}
            </Text>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              {standing.items.length} {standing.items.length === 1 ? 'item' : 'items'} graded so far
            </Text>
          </View>
        </View>,
      ),
    );
  }

  if (instructors.length > 0) {
    // Names only: the design's Email button needs an address, and Brightspace left that field empty for Dal.
    cards.push(
      <View key="Instructors" style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <View style={styles.cardHead}>
          <Icon name="person" size={18} color={colors.muted} />
          <Text style={[styles.cardTitle, { color: colors.text }]}>Instructors</Text>
        </View>
        {instructors.map((name) => (
          <View key={name} style={[styles.row, { borderTopColor: colors.line }]}>
            <Text style={{ color: colors.text, fontSize: textSizes.medium }}>{name}</Text>
          </View>
        ))}
      </View>,
    );
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {cards}
      {cards.length === 0 ? (
        <Text style={[styles.empty, { color: colors.muted }]}>
          {isLoading ? 'Loading…' : 'Nothing to show here yet. Content, Work, News and Grades have the details.'}
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 12, gap: 12, flexGrow: 1 },
  card: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 4,
  },
  cardTitle: { flex: 1, fontSize: textSizes.medium, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  empty: { padding: 24, textAlign: 'center', fontSize: textSizes.medium },
});
