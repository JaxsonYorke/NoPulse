import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useCourseContent } from '../../hooks/useCourseContent';
import { useCourseGrades } from '../../hooks/useCourseGrades';
import { OverviewWidget, useOverviewLayout } from '../../hooks/useCourseTabLayout';
import { useCourseWork } from '../../hooks/useCourseWork';
import { useInboxData } from '../../hooks/useInboxData';
import { useTheme } from '../../hooks/useTheme';
import { getInstructors } from '../../repository/instructorRepository';
import { Course } from '../../types/course';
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
  const grades = useCourseGrades(course);
  const standing = grades.standing;
  const layout = useOverviewLayout();
  const instructorsQuery = useQuery({
    queryKey: ['instructors', course.id],
    queryFn: () => getInstructors(course.id),
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
  const instructors = instructorsQuery.data?.data ?? [];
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

  const cards: Partial<Record<OverviewWidget, ReactNode>> = {};
  if (latestNews.length > 0) {
    cards.Announcements = card(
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
    );
  }
  if (dueSoon.length > 0) {
    cards['Due soon'] = card(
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
    );
  }
  if (newTopics > 0) {
    cards['New in Content'] = card(
      'New in Content',
      'news',
      'Content',
      <View style={[styles.row, { borderTopColor: colors.line }]}>
        <Text style={{ color: colors.text, fontSize: textSizes.medium }}>
          {newTopics} new {newTopics === 1 ? 'topic' : 'topics'} you have not opened
        </Text>
      </View>,
    );
  }
  if (standing) {
    // Like the Grades tab: the standing, then the first few items, each opening its assignment when it has one.
    const firstRows = grades.rows.filter((row) => row.valueText).slice(0, 3);
    cards.Grades = card(
      'Grades',
      'grades',
      'Grades',
      <>
        <View style={[styles.row, { borderTopColor: colors.line }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: textSizes.large, fontWeight: '800' }}>
              {standing.percent}%{standing.isWeighted ? ' weighted' : ' estimate'}
            </Text>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              {grades.rows.filter((row) => row.valueText).length} of {grades.rows.length} graded
            </Text>
          </View>
        </View>
        {firstRows.map((row) => {
          const assignment = grades.assignments[row.id];
          return (
            <Pressable
              key={row.id}
              disabled={!assignment}
              accessibilityRole={assignment ? 'button' : undefined}
              onPress={() =>
                assignment &&
                navigation.navigate('Assignment', {
                  courseId: course.id,
                  folderId: assignment.folderId,
                  title: assignment.title,
                  dueLabel: '',
                  statusLabel: 'Graded',
                })
              }
              style={[styles.row, { borderTopColor: colors.line }]}
            >
              <Text style={{ flex: 1, color: colors.text, fontSize: textSizes.medium }}>{row.name}</Text>
              <Text style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700' }}>{row.valueText}</Text>
              {assignment ? <Icon name="forward" size={16} color={colors.muted} /> : null}
            </Pressable>
          );
        })}
      </>,
    );
  }

  if (instructors.length > 0) {
    // Names only: the design's Email button needs an address, and Brightspace left that field empty for Dal.
    cards.Instructors = (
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
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {layout.shown.map((name) => cards[name])}
      {Object.keys(cards).length === 0 ? (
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
