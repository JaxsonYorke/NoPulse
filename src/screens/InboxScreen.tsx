import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import AnnouncementRow from '../components/rows/AnnouncementRow';
import CenteredMessage from '../components/layout/CenteredMessage';
import { Chip, ChipBar } from '../components/ui/Chip';
import GroupTitle from '../components/ui/GroupTitle';
import OfflineNotice from '../components/layout/OfflineNotice';
import RowSheet from '../components/overlays/RowSheet';
import ScreenContainer from '../components/layout/ScreenContainer';
import { AnnouncementRowSkeleton, SkeletonGroupTitle } from '../components/ui/Skeletons';
import TextButton from '../components/ui/TextButton';
import TopBar from '../components/layout/TopBar';
import FakeDataBanner from '../components/layout/FakeDataBanner';
import { useCourseColours } from '../hooks/useCourseColours';
import { useInboxData } from '../hooks/useInboxData';
import { useRowNotes } from '../hooks/useRowNotes';
import { useTheme } from '../hooks/useTheme';
import { Announcement } from '../types/announcement';
import { quickReminder } from '../utils/reminderOptions';

type InboxFilter = 'all' | 'unread' | 'pinned';

export default function InboxScreen() {
  const { colors } = useTheme();
  const { status, minutesSinceUpdate, announcements } = useInboxData();
  const { getHue } = useCourseColours();
  const { notes, reminders, setNote, setReminder } = useRowNotes();
  const [filter, setFilter] = useState<InboxFilter>('all');
  // Brightspace has no read flag for announcements, so read marks are the owner's own (kept on the phone later).
  const [unreadOverrides, setUnreadOverrides] = useState<Record<string, boolean>>({});
  // The owner's own pins. An instructor's pin comes with the announcement.
  const [ownerPins, setOwnerPins] = useState<Record<string, boolean>>({});
  const [sheetAnnouncement, setSheetAnnouncement] = useState<Announcement | null>(null);

  function isUnread(announcement: Announcement) {
    return unreadOverrides[announcement.id] ?? announcement.isUnread;
  }
  function isPinned(announcement: Announcement) {
    return announcement.isPinnedByInstructor || !!ownerPins[announcement.id];
  }
  function setUnread(announcement: Announcement, value: boolean) {
    setUnreadOverrides((current) => ({ ...current, [announcement.id]: value }));
  }
  function togglePin(announcement: Announcement) {
    setOwnerPins((current) => ({ ...current, [announcement.id]: !current[announcement.id] }));
  }
  function markAllRead() {
    const next: Record<string, boolean> = {};
    announcements.forEach((announcement) => {
      next[announcement.id] = false;
    });
    setUnreadOverrides(next);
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
          { label: 'Remind me tomorrow', icon: 'clock', onPress: () => setReminder(announcement.id, quickReminder) },
        ]}
        // Opening an announcement is not designed yet, so for now it only marks it read.
        onPress={() => setUnread(announcement, false)}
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
          onButtonPress={() => undefined}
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
    if (shown.length === 0) {
      return <CenteredMessage message="Nothing of this kind." />;
    }
    const nodes = [];
    let lastGroup = '';
    for (const announcement of shown) {
      const group = isPinned(announcement) ? 'Pinned' : announcement.group;
      if (group !== lastGroup) {
        lastGroup = group;
        nodes.push(<GroupTitle key={`group-${group}`} label={group} />);
      }
      nodes.push(renderRow(announcement));
    }
    return nodes;
  }

  const filters: { value: InboxFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: 'Unread' },
    { value: 'pinned', label: 'Pinned' },
  ];

  return (
    <ScreenContainer>
      <TopBar kind="main" title="Inbox" />
      <FakeDataBanner what="THESE MESSAGES" />
      {status === 'offline' ? (
        <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={() => undefined} />
      ) : null}
      <ChipBar trailing={<TextButton small label="Mark all read" onPress={markAllRead} />}>
        {filters.map((item) => (
          <Chip
            key={item.value}
            label={item.label}
            selected={filter === item.value}
            onPress={() => setFilter(item.value)}
          />
        ))}
      </ChipBar>
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        {renderContent()}
      </ScrollView>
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
        onSetReminder={(label) => sheetAnnouncement && setReminder(sheetAnnouncement.id, label)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
});
