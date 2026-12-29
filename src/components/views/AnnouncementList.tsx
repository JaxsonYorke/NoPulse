import { useNavigation } from '@react-navigation/native';
import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import AnnouncementRow from '../../components/rows/AnnouncementRow';
import CenteredMessage from '../../components/layout/CenteredMessage';
import { Chip, ChipBar } from '../../components/ui/Chip';
import GroupTitle from '../../components/ui/GroupTitle';
import OfflineNotice from '../../components/layout/OfflineNotice';
import PopupMenu from '../../components/overlays/Menu';
import { useSavedSetting } from '../../hooks/useSavedSetting';
import RowSheet from '../../components/overlays/RowSheet';
import { AnnouncementRowSkeleton, SkeletonGroupTitle } from '../../components/ui/Skeletons';
import Text from '../../components/ui/Text';
import TextButton from '../../components/ui/TextButton';
import { useCourseColours } from '../../hooks/useCourseColours';
import { useInboxData } from '../../hooks/useInboxData';
import { useItemState } from '../../hooks/useItemState';
import { useReminders } from '../../hooks/useReminders';
import { useTheme } from '../../hooks/useTheme';
import { Announcement } from '../../types/announcement';
import { markedUnread } from '../../utils/buildAnnouncements';
import { formatReminderTime, quickReminder } from '../../utils/reminderOptions';
import { textSizes } from '../../utils/theme';
import { useNow } from '../../hooks/useNow';

type InboxFilter = 'all' | 'unread' | 'pinned';
const newsViews = ['previews', 'compact'] as const;
type NewsView = (typeof newsViews)[number];

// The announcement list with its filters, shared by the Inbox (pinned courses) and a course's News tab (one course).
export default function AnnouncementList({ courseId }: { courseId?: string }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const {
    status,
    minutesSinceUpdate,
    announcements,
    hasNoCourses,
    pendingCourseCount,
    failedCourseCount,
    refresh,
    isRefreshing,
  } = useInboxData(courseId);
  const { getHue } = useCourseColours();
  const now = useNow();
  const { stateById, setState, setNote: saveNote } = useItemState();
  const { reminders: savedReminders, setForItem } = useReminders();
  const notes: Record<string, string | undefined> = {};
  for (const [id, state] of Object.entries(stateById)) notes[id] = state.note;
  const reminders: Record<string, string> = {};
  savedReminders.forEach((reminder) => {
    if (reminder.itemId) reminders[reminder.itemId] = formatReminderTime(reminder.remindAt, now);
  });
  const setNote = saveNote;
  function setReminder(announcement: Announcement, option: string | null) {
    return setForItem({ id: announcement.id, title: announcement.title, courseId: announcement.course.id }, option);
  }
  const [filter, setFilter] = useState<InboxFilter>('all');
  const { value: view, setValue: setView } = useSavedSetting<NewsView>('newsView', 'previews', newsViews);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
  // The owner's own pins. An instructor's pin comes with the announcement.
  const [ownerPins, setOwnerPins] = useState<Record<string, boolean>>({});
  const [sheetAnnouncement, setSheetAnnouncement] = useState<Announcement | null>(null);

  // Brightspace has no read flag for announcements, so the read marks are the owner's own, saved on the phone.
  // The hook already counts them in isUnread.
  function isUnread(announcement: Announcement) {
    return announcement.isUnread;
  }
  function isPinned(announcement: Announcement) {
    return announcement.isPinnedByInstructor || !!ownerPins[announcement.id];
  }
  function setUnread(announcement: Announcement, value: boolean) {
    return setState(announcement.id, { doneAt: value ? markedUnread : now });
  }
  function togglePin(announcement: Announcement) {
    setOwnerPins((current) => ({ ...current, [announcement.id]: !current[announcement.id] }));
  }
  function markAllRead() {
    announcements.filter(isUnread).forEach((announcement) => setUnread(announcement, false));
  }

  // Pinned ones first, then the order they came in.
  const sorted = announcements
    .map((announcement, index) => ({ announcement, index }))
    .sort((a, b) => Number(isPinned(b.announcement)) - Number(isPinned(a.announcement)) || a.index - b.index)
    .map((entry) => entry.announcement);
  const shown = sorted.filter(
    (announcement) =>
      filter === 'all' ||
      (filter === 'unread' && isUnread(announcement)) ||
      (filter === 'pinned' && isPinned(announcement)),
  );

  function renderRow(announcement: Announcement) {
    return (
      <AnnouncementRow
        key={announcement.id}
        announcement={announcement}
        courseHue={getHue(announcement.course)}
        isUnread={isUnread(announcement)}
        isPinnedByOwner={!!ownerPins[announcement.id]}
        isInCourse={!!courseId}
        isCompact={view === 'compact'}
        note={notes[announcement.id]}
        reminder={reminders[announcement.id]}
        menuItems={[
          {
            label: ownerPins[announcement.id] ? 'Remove your pin' : 'Pin to the top',
            icon: 'pin',
            onPress: () => togglePin(announcement),
          },
          {
            label: isUnread(announcement) ? 'Mark as read' : 'Mark as unread',
            icon: isUnread(announcement) ? 'check' : 'inbox',
            onPress: () => setUnread(announcement, !isUnread(announcement)),
          },
          { label: 'Add a note', icon: 'assignment', onPress: () => setSheetAnnouncement(announcement) },
          { label: 'Remind me tomorrow', icon: 'clock', onPress: () => setReminder(announcement, quickReminder) },
        ]}
        onPress={() => {
          setUnread(announcement, false);
          navigation.navigate('Announcement', {
            title: announcement.title,
            body: announcement.body,
            courseCode: announcement.course.code,
            postedLabel: announcement.timeLabel,
          });
        }}
        onPressMore={() => setSheetAnnouncement(announcement)}
      />
    );
  }

  function renderContent() {
    if (status === 'loading') {
      return [0, 1].map((group) => (
        <View key={group}>
          <SkeletonGroupTitle />
          {[0, 1, 2].map((row) => (
            <AnnouncementRowSkeleton key={row} index={group * 3 + row} />
          ))}
        </View>
      ));
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load announcements"
          message="Brightspace did not answer. Your saved announcements are still safe."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (hasNoCourses) {
      return (
        <CenteredMessage
          icon="inbox"
          title="No courses to show"
          message="Every current course is hidden. Open the Hidden section at the bottom of Courses to bring one back."
        />
      );
    }
    if (announcements.length === 0 && pendingCourseCount > 0) {
      return (
        <View>
          <SkeletonGroupTitle />
          {[0, 1, 2].map((row) => (
            <AnnouncementRowSkeleton key={row} index={row} />
          ))}
        </View>
      );
    }
    if (announcements.length === 0 && failedCourseCount > 0) {
      return (
        <CenteredMessage
          title="Could not load some announcements"
          message="Brightspace did not answer for every course. Try again to check the rest."
          buttonLabel="Try again"
          onButtonPress={refresh}
        />
      );
    }
    if (announcements.length === 0) {
      return (
        <CenteredMessage
          icon="inbox"
          title="No announcements"
          message="Announcements from your instructors show up here."
        />
      );
    }
    const nodes: ReactNode[] = [];
    let lastGroup = '';
    if (shown.length === 0) {
      nodes.push(<CenteredMessage key="empty-filter" message="Nothing of this kind." />);
    } else {
      for (const announcement of shown) {
        const group = isPinned(announcement) ? 'Pinned' : announcement.group;
        // A course's News tab is one list with no date headings (design: CourseNewsScreen); only the Inbox groups by date.
        if (group !== lastGroup && (!courseId || group === 'Pinned')) {
          lastGroup = group;
          nodes.push(<GroupTitle key={`group-${group}`} label={group} />);
        }
        nodes.push(renderRow(announcement));
      }
    }
    return (
      <>
        {nodes}
        {pendingCourseCount > 0 ? (
          <View>
            <SkeletonGroupTitle />
            {[0, 1, 2].map((row) => (
              <AnnouncementRowSkeleton key={row} index={row} />
            ))}
          </View>
        ) : null}
        {failedCourseCount > 0 ? (
          <View style={styles.partialError}>
            <Text style={{ color: colors.danger, fontSize: textSizes.small, flex: 1 }}>
              Announcements could not load for {failedCourseCount} {failedCourseCount === 1 ? 'course' : 'courses'}.
            </Text>
            <TextButton label="Try again" onPress={refresh} small />
          </View>
        ) : null}
      </>
    );
  }

  const filters: { value: InboxFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: 'Unread' },
    { value: 'pinned', label: 'Pinned' },
  ];

  return (
    <>
      {status === 'offline' ? <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={refresh} /> : null}
      <ChipBar
        trailing={
          <>
            <TextButton small label="Mark all read" onPress={markAllRead} />
            {courseId ? <TextButton small label="View ▾" onPress={() => setIsViewMenuOpen(true)} /> : null}
          </>
        }
      >
        {filters.map((item) => (
          <Chip
            key={item.value}
            label={item.label}
            selected={filter === item.value}
            onPress={() => setFilter(item.value)}
          />
        ))}
      </ChipBar>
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
          { label: 'With previews', checked: view === 'previews', onPress: () => void setView('previews') },
          { label: 'Compact', checked: view === 'compact', onPress: () => void setView('compact') },
        ]}
      />
      <RowSheet
        title={sheetAnnouncement ? sheetAnnouncement.title : null}
        onClose={() => setSheetAnnouncement(null)}
        extraActions={
          sheetAnnouncement
            ? [
                {
                  label: ownerPins[sheetAnnouncement.id] ? 'Unpin from the top' : 'Pin to the top',
                  icon: 'pin',
                  onPress: () => togglePin(sheetAnnouncement),
                },
              ]
            : []
        }
        isRead={sheetAnnouncement ? !isUnread(sheetAnnouncement) : undefined}
        onToggleRead={sheetAnnouncement ? () => setUnread(sheetAnnouncement, !isUnread(sheetAnnouncement)) : undefined}
        note={sheetAnnouncement ? notes[sheetAnnouncement.id] : undefined}
        reminder={sheetAnnouncement ? reminders[sheetAnnouncement.id] : undefined}
        onSaveNote={(text) => sheetAnnouncement && setNote(sheetAnnouncement.id, text)}
        onSetReminder={(label) => sheetAnnouncement && setReminder(sheetAnnouncement, label)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  partialError: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
});
