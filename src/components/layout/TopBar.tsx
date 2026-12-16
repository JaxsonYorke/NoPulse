import { useNavigation } from '@react-navigation/native';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeedbackMode } from '../../feedback/FeedbackMode';
import { useReminders } from '../../hooks/useReminders';
import { useTheme } from '../../hooks/useTheme';
import { useTopBarData } from '../../hooks/useTopBarData';
import { textSizes } from '../../utils/theme';
import Avatar from '../ui/Avatar';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';

type TopBarProps = {
  title: string;
  // "main": profile picture left, bell with the unread count right. "pushed": back arrow left, an optional action right.
  kind: 'main' | 'pushed';
  action?: ReactNode;
};

// The bar at the top of every screen (decisions 0011 and 0013). Its height is 56 plus the status bar.
export default function TopBar({ title, kind, action }: TopBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { initials, unreadCount } = useTopBarData();
  const { reminders } = useReminders();
  const feedbackMode = useFeedbackMode();

  return (
    <View style={[styles.bar, { backgroundColor: colors.surface, paddingTop: insets.top, minHeight: 56 + insets.top }]}>
      <View style={styles.left}>
        {kind === 'main' ? (
          <>
            <IconButton label="Profile" onPress={() => navigation.navigate('Profile')}>
              <Avatar initials={initials} />
            </IconButton>
            {/* The feedback bubble (decision 0015): the round button next to the profile picture. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send feedback"
              onPress={feedbackMode.start}
              style={[styles.bubble, { backgroundColor: colors.surfaceRaised }]}
            >
              <Icon name="forum" size={20} color={colors.accentInk} />
            </Pressable>
          </>
        ) : (
          <IconButton label="Back" icon="back" onPress={() => navigation.goBack()} />
        )}
      </View>
      <Text numberOfLines={1} style={[styles.title, { color: colors.text }, kind === 'main' && { maxWidth: 110 }]}>
        {title}
      </Text>
      <View style={styles.right}>
        {kind === 'main' ? (
          <IconButton label="Search" icon="search" onPress={() => navigation.navigate('Search')} />
        ) : null}
        {kind === 'main' ? (
          <IconButton label="Reminders" onPress={() => navigation.navigate('Reminders')}>
            <Icon name="clock" color={colors.text} />
            {reminders.length > 0 ? (
              <View style={[styles.badge, { backgroundColor: colors.accent, borderColor: colors.surface }]}>
                <Text style={[styles.badgeText, { color: colors.accentText }]}>
                  {reminders.length > 99 ? '99+' : reminders.length}
                </Text>
              </View>
            ) : null}
          </IconButton>
        ) : null}
        {kind === 'main' ? (
          <IconButton label="Notifications" onPress={() => navigation.navigate('Notifications')}>
            <Icon name="bell" color={colors.text} />
            {unreadCount > 0 ? (
              <View style={[styles.badge, { backgroundColor: colors.danger, borderColor: colors.surface }]}>
                <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            ) : null}
          </IconButton>
        ) : (
          action
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 },
  left: { flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' },
  right: { flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  bubble: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
  title: { maxWidth: 190, fontSize: textSizes.large, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  badge: {
    position: 'absolute',
    top: 6,
    right: 4,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
});
