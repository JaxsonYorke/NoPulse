import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { ReactNode, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useCourseContent } from '../../hooks/useCourseContent';
import { useCensorMode } from '../../hooks/useCensorMode';
import { useCourseGrades } from '../../hooks/useCourseGrades';
import { OverviewWidget, useOverviewLayout } from '../../hooks/useCourseTabLayout';
import { useCourseWork } from '../../hooks/useCourseWork';
import { useInboxData } from '../../hooks/useInboxData';
import { useTheme } from '../../hooks/useTheme';
import { getInstructors } from '../../repository/instructorRepository';
import { Course } from '../../types/course';
import { brightspaceBaseUrl } from '../../api/brightspaceConfig';
import { listCourseFiles } from '../../utils/listCourseFiles';
import { listCourseLinks } from '../../utils/listCourseLinks';
import { topicScreenFor } from '../../utils/topicScreenFor';
import { textSizes } from '../../utils/theme';
import HiddenValue from '../ui/HiddenValue';
import Icon, { IconName } from '../ui/Icon';
import Pill from '../ui/Pill';
import TextButton from '../ui/TextButton';

type OverviewListProps = { course: Course; onSeeAll: (tab: 'Content' | 'News' | 'Work' | 'Grades' | 'Files') => void };

// The Overview tab of a course (design: CourseScreen): sections made from the data of the other tabs, each a small heading with
// See all and a flat white block of rows with round icons. A section with nothing to show is left out. Not built: Course links
// and Recent files are built from Content; not built: the Email button on instructors (Dal's class list has no addresses).
export default function OverviewList({ course, onSeeAll }: OverviewListProps) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const inbox = useInboxData(course.id);
  const work = useCourseWork(course);
  const content = useCourseContent(course);
  const grades = useCourseGrades(course);
  const standing = grades.standing;
  const layout = useOverviewLayout();
  // Censor mode (set on the Grades tab) hides every grade here too until it is tapped.
  const { isCensored } = useCensorMode();
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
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

  function card(
    title: string,
    _icon: IconName,
    seeAll: 'Content' | 'News' | 'Work' | 'Grades' | 'Files' | null,
    rows: ReactNode,
  ) {
    return (
      <View key={title} style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: colors.muted }]}>{title}</Text>
          {seeAll ? <TextButton small label="See all" onPress={() => onSeeAll(seeAll)} /> : null}
        </View>
        <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line }]}>{rows}</View>
      </View>
    );
  }

  // One row: a round icon (or initials), a title and a line under it, and something at the right.
  function crow(
    key: string,
    icon: IconName | string,
    title: string,
    sub: string,
    options: { unread?: boolean; right?: ReactNode; onPress?: () => void } = {},
  ) {
    return (
      <Pressable
        key={key}
        disabled={!options.onPress}
        accessibilityRole={options.onPress ? 'button' : undefined}
        onPress={options.onPress}
        style={[styles.row, { borderBottomColor: colors.line }]}
      >
        <View style={[styles.circle, { backgroundColor: colors.surfaceRaised }]}>
          {icon.length <= 2 ? (
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{icon}</Text>
          ) : (
            <Icon name={icon as IconName} size={18} color={colors.muted} />
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={{
              color: colors.text,
              fontSize: textSizes.large,
              lineHeight: 21,
              fontWeight: options.unread ? '700' : '400',
            }}
          >
            {title}
          </Text>
          {sub ? (
            <Text numberOfLines={2} style={{ color: colors.muted, fontSize: textSizes.small }}>
              {sub}
            </Text>
          ) : null}
        </View>
        {options.right}
        {options.unread ? <View style={[styles.dot, { backgroundColor: colors.accentInk }]} /> : null}
      </Pressable>
    );
  }

  const cards: Partial<Record<OverviewWidget, ReactNode>> = {};
  if (latestNews.length > 0) {
    cards.Announcements = card(
      'Announcements',
      'news',
      'News',
      latestNews.map((announcement) =>
        crow('a' + announcement.id, 'inbox', announcement.title, announcement.preview, {
          unread: announcement.isUnread,
          right: (
            <Text style={{ color: colors.muted, fontSize: textSizes.small, alignSelf: 'flex-start' }}>
              {announcement.timeLabel}
            </Text>
          ),
          onPress: () =>
            navigation.navigate('Announcement', {
              title: announcement.title,
              body: announcement.body,
              courseCode: announcement.course.code,
              postedLabel: announcement.timeLabel,
            }),
        }),
      ),
    );
  }
  if (dueSoon.length > 0) {
    cards['Due soon'] = card(
      'Due soon',
      'clock',
      'Work',
      dueSoon.map((item) => {
        const [kind, courseId, folderId] = item.id.split(':');
        const isSoon = /^(Today|Tomorrow)/.test(item.dueLabel);
        return crow(
          'd' + item.id,
          item.type === 'quiz' ? 'quiz' : 'assignment',
          item.title,
          item.dueLabel ? item.dueLabel : 'No due date',
          {
            right:
              item.status === 'overdue' ? (
                <Pill tone="due" icon="clock" label="Overdue" />
              ) : isSoon ? (
                <Pill tone="due" icon="clock" label="Soon" />
              ) : undefined,
            onPress:
              kind === 'assignment' && courseId && folderId
                ? () =>
                    navigation.navigate('Assignment', {
                      courseId,
                      folderId,
                      title: item.title,
                      dueLabel: item.dueLabel,
                      statusLabel: '',
                    })
                : undefined,
          },
        );
      }),
    );
  }
  if (newTopics > 0) {
    cards['New in Content'] = card(
      'New in Content',
      'news',
      'Content',
      crow(
        'n',
        'news',
        `${newTopics} new ${newTopics === 1 ? 'item' : 'items'} since your last visit`,
        content.modules
          .flatMap((module) => module.topics.filter((topic) => topic.isUnread).map((topic) => topic.title))
          .slice(0, 3)
          .join(', '),
        { unread: true, onPress: () => onSeeAll('Content') },
      ),
    );
  }
  if (standing) {
    // The standing like the Grades screen's summary (design: .gsum), then the graded items; each opens its assignment.
    const isStandingHidden = isCensored && !revealed.standing;
    const graded = grades.rows.filter((row) => row.valueText);
    cards.Grades = card(
      'Grades',
      'grades',
      'Grades',
      <>
        <Pressable
          accessibilityRole="button"
          onPress={() => onSeeAll('Grades')}
          style={[styles.gsum, { borderBottomColor: colors.line }]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
            <HiddenValue
              isHidden={isStandingHidden}
              onReveal={() => setRevealed({ ...revealed, standing: true })}
              style={{ color: colors.text, fontSize: 26, fontWeight: '800' }}
            >
              {`${standing.percent}%`}
            </HiddenValue>
            <Text style={{ color: colors.muted, fontSize: textSizes.small, fontWeight: '500' }}>
              {standing.isWeighted ? 'weighted' : 'estimate'}
            </Text>
          </View>
          <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
            {graded.length} of {grades.rows.length} items graded
          </Text>
          <View style={[styles.bar, { backgroundColor: colors.surfaceRaised }]}>
            <View
              style={{
                width: `${isStandingHidden ? 0 : standing.percent}%`,
                height: '100%',
                backgroundColor: colors.grade,
              }}
            />
          </View>
        </Pressable>
        {graded.slice(0, 3).map((row) => {
          const assignment = grades.assignments[row.id];
          return crow('g' + row.id, 'grades', row.name, '', {
            right: (
              <HiddenValue
                isHidden={isCensored && !revealed[row.id]}
                onReveal={() => setRevealed({ ...revealed, [row.id]: true })}
                style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700' }}
              >
                {row.valueText}
              </HiddenValue>
            ),
            onPress: assignment
              ? () =>
                  navigation.navigate('Assignment', {
                    courseId: course.id,
                    folderId: assignment.folderId,
                    title: assignment.title,
                    dueLabel: '',
                    statusLabel: 'Graded',
                  })
              : undefined,
          });
        })}
      </>,
    );
  }
  if (instructors.length > 0) {
    cards.Instructors = card(
      'Instructors',
      'person',
      null,
      // The design shows two or three; a big course lists dozens, which would push the rest of the page out of reach.
      instructors
        .slice(0, 3)
        .map((name) =>
          crow(
            'i' + name,
            name
              .split(' ')
              .map((word) => word.charAt(0))
              .join('')
              .slice(0, 2),
            name,
            'Instructor',
          ),
        )
        .concat(
          instructors.length > 3
            ? [crow('more', 'person', `${instructors.length - 3} more`, 'Instructors and TAs in this course')]
            : [],
        ),
    );
  }

  const courseLinks = listCourseLinks(content.modules).slice(0, 3);
  if (courseLinks.length > 0) {
    cards['Course links'] = card(
      'Course links',
      'external',
      null,
      courseLinks.map((topic) =>
        crow('l' + topic.id, 'external', topic.title, 'Opens in your browser', {
          onPress: () => void Linking.openURL(topic.url as string),
        }),
      ),
    );
  }
  // Newest first by the date Brightspace gives; files without a date come last.
  const recentFiles = listCourseFiles(content.modules)
    .sort((a, b) => (b.modifiedAt ?? 0) - (a.modifiedAt ?? 0))
    .slice(0, 3);
  if (recentFiles.length > 0) {
    cards['Recent files'] = card(
      'Recent files',
      'assignment',
      'Files',
      recentFiles.map((file) =>
        crow('f' + file.id, 'assignment', file.name, file.folder, {
          onPress: () => {
            const url = file.url.startsWith('/') ? `${brightspaceBaseUrl}${file.url}` : file.url;
            navigation.navigate(topicScreenFor(url), { url, title: file.name, courseId: course.id });
          },
        }),
      ),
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
      <View style={{ height: 16 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  section: { marginTop: 14 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 6,
    minHeight: 28,
  },
  sectionTitle: { fontSize: textSizes.small, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  box: { borderTopWidth: 1, borderBottomWidth: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  circle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  gsum: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 8, marginBottom: 2 },
  empty: { padding: 24, textAlign: 'center', fontSize: textSizes.medium },
});
