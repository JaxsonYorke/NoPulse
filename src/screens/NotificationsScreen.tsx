import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import CenteredMessage from '../components/layout/CenteredMessage';
import { Chip, ChipBar } from '../components/ui/Chip';
import GroupTitle from '../components/ui/GroupTitle';
import IconButton from '../components/ui/IconButton';
import PopupMenu from '../components/overlays/Menu';
import NotificationRow from '../components/rows/NotificationRow';
import OfflineNotice from '../components/layout/OfflineNotice';
import RowSheet from '../components/overlays/RowSheet';
import ScreenContainer from '../components/layout/ScreenContainer';
import { NotificationRowSkeleton } from '../components/ui/Skeletons';
import TextButton from '../components/ui/TextButton';
import TopBar from '../components/layout/TopBar';
import FakeDataBanner from '../components/layout/FakeDataBanner';
import { useNotificationsData } from '../hooks/useNotificationsData';
import { useRowNotes } from '../hooks/useRowNotes';
import { useTheme } from '../hooks/useTheme';
import { NotificationItem, NotificationKind } from '../types/notification';
import { quickReminder } from '../utils/reminderOptions';

type NotificationFilter = 'all' | NotificationKind;

const filters: { value: NotificationFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'due', label: 'Due soon' },
  { value: 'grade', label: 'Grades' },
  { value: 'news', label: 'News' },
];

// Pushed from the bell. Grades stay hidden until their row is opened (decision 0013).
export default function NotificationsScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { status, minutesSinceUpdate, notifications } = useNotificationsData();
  const { notes, reminders, setNote, setReminder } = useRowNotes();
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [unreadOverrides, setUnreadOverrides] = useState<Record<string, boolean>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  // On: even grades that were read stay hidden until opened. Off: only unread grades are hidden.
  const [hideGrades, setHideGrades] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [sheetNotification, setSheetNotification] = useState<NotificationItem | null>(null);

  function isUnread(item: NotificationItem) {
    return unreadOverrides[item.id] ?? item.isUnread;
  }
  function setUnread(item: NotificationItem, value: boolean) {
    setUnreadOverrides((current) => ({ ...current, [item.id]: value }));
  }
  function markAllRead() {
    const next: Record<string, boolean> = {};
    notifications.forEach((item) => {
      next[item.id] = false;
    });
    setUnreadOverrides(next);
  }
  function open(item: NotificationItem) {
    setUnread(item, false);
    setRevealedIds((current) => ({ ...current, [item.id]: true }));
  }

  const shown = notifications.filter((item) => filter === 'all' || item.kind === filter);
  const isLive = status === 'ready' || status === 'offline';

  function renderContent() {
    if (status === 'loading') {
      return [0, 1, 2, 3, 4, 5, 6, 7].map((index) => <NotificationRowSkeleton key={index} index={index} />);
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load notifications"
          message="Brightspace did not answer. Your saved data is still safe."
          buttonLabel="Try again"
          onButtonPress={() => undefined}
        />
      );
    }
    if (notifications.length === 0) {
      return (
        <CenteredMessage
          icon="bell"
          title="No notifications"
          message="Due dates, grades and announcements will show up here when there is something to show."
        />
      );
    }
    if (shown.length === 0) {
      return <CenteredMessage message="Nothing of this kind." />;
    }
    const nodes = [];
    let lastGroup = '';
    for (const item of shown) {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        nodes.push(<GroupTitle key={`group-${item.group}`} label={item.group} />);
      }
      nodes.push(
        <NotificationRow
          key={item.id}
          item={item}
          isUnread={isUnread(item)}
          isScoreHidden={(hideGrades || isUnread(item)) && !revealedIds[item.id]}
          note={notes[item.id]}
          reminder={reminders[item.id]}
          menuItems={[
            {
              label: isUnread(item) ? 'Mark as read' : 'Mark as unread',
              icon: isUnread(item) ? 'check' : 'inbox',
              onPress: () => setUnread(item, !isUnread(item)),
            },
            { label: 'Add a note', icon: 'assignment', onPress: () => setSheetNotification(item) },
            { label: 'Remind me tomorrow', icon: 'clock', onPress: () => setReminder(item.id, quickReminder) },
          ]}
          onPress={() => open(item)}
          onPressMore={() => setSheetNotification(item)}
        />,
      );
    }
    return nodes;
  }

  return (
    <ScreenContainer>
      <TopBar
        kind="pushed"
        title="Notifications"
        action={
          isLive ? (
            <View style={styles.actions}>
              <TextButton label="Mark all read" onPress={markAllRead} />
              <IconButton label="More" icon="more" onPress={() => setIsMenuOpen(true)} />
            </View>
          ) : undefined
        }
      />
      <FakeDataBanner what="THESE NOTIFICATIONS" />
      {status === 'offline' ? (
        <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={() => undefined} />
      ) : null}
      {isLive || status === 'loading' ? (
        <ChipBar>
          {filters.map((item) => (
            <Chip
              key={item.value}
              label={item.label}
              selected={filter === item.value}
              onPress={() => setFilter(item.value)}
            />
          ))}
        </ChipBar>
      ) : null}
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        {renderContent()}
      </ScrollView>
      <PopupMenu
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        items={[
          { label: 'Mark all as read', icon: 'check', onPress: markAllRead },
          {
            label: 'Hide grades until opened',
            icon: 'lock',
            checked: hideGrades,
            onPress: () => setHideGrades((current) => !current),
          },
          {
            label: 'Notification settings',
            icon: 'settings',
            onPress: () => navigation.navigate('NotificationSettings'),
          },
        ]}
      />
      <RowSheet
        title={sheetNotification ? sheetNotification.title : null}
        onClose={() => setSheetNotification(null)}
        isRead={sheetNotification ? !isUnread(sheetNotification) : undefined}
        onToggleRead={sheetNotification ? () => setUnread(sheetNotification, !isUnread(sheetNotification)) : undefined}
        note={sheetNotification ? notes[sheetNotification.id] : undefined}
        reminder={sheetNotification ? reminders[sheetNotification.id] : undefined}
        onSaveNote={(text) => sheetNotification && setNote(sheetNotification.id, text)}
        onSetReminder={(label) => sheetNotification && setReminder(sheetNotification.id, label)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  actions: { flexDirection: 'row', alignItems: 'center' },
});
