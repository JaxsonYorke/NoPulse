import { StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { NotificationItem, NotificationKind } from '../../types/notification';
import { textSizes } from '../../utils/theme';
import HiddenValue from '../ui/HiddenValue';
import Icon, { IconName } from '../ui/Icon';
import IconButton from '../ui/IconButton';
import LongPressMenu from '../overlays/LongPressMenu';
import { MenuItem } from '../overlays/Menu';
import RowExtras from './RowExtras';

const kindIcons: Record<NotificationKind, IconName> = { due: 'clock', grade: 'check', news: 'news' };

type NotificationRowProps = {
  item: NotificationItem;
  isUnread: boolean;
  // A grade stays hidden until the row is opened.
  isScoreHidden: boolean;
  note?: string;
  reminder?: string;
  menuItems: MenuItem[];
  onPress: () => void;
  onPressMore: () => void;
};

// One notification: the kind's round icon, the title, the course and detail line, and how long ago.
export default function NotificationRow({
  item,
  isUnread,
  isScoreHidden,
  note,
  reminder,
  menuItems,
  onPress,
  onPressMore,
}: NotificationRowProps) {
  const { colors } = useTheme();
  const kindColour = item.kind === 'due' ? colors.due : item.kind === 'grade' ? colors.grade : colors.news;
  const detail =
    item.kind === 'due'
      ? ` · ${item.dueTime}`
      : item.kind === 'news'
        ? ' · Announcement'
        : item.scoreText === ''
          ? ' · Grade'
          : ' · ';

  return (
    <LongPressMenu feedbackName="A notification row" onPress={onPress} menuItems={menuItems}>
      <View style={[styles.row, { borderBottomColor: colors.line }]}>
        <View style={[styles.badge, { backgroundColor: colors.surfaceRaised }]}>
          <Icon name={kindIcons[item.kind]} size={20} color={kindColour} />
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, { color: colors.text, fontWeight: isUnread ? '700' : '400' }]}>{item.title}</Text>
          <View style={styles.subLine}>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              {item.course.code}
              {detail}
            </Text>
            {item.kind === 'grade' && item.scoreText !== '' ? (
              <HiddenValue
                isHidden={isScoreHidden}
                onReveal={onPress}
                style={{ color: colors.muted, fontSize: textSizes.small }}
              >
                {item.scoreText}
              </HiddenValue>
            ) : null}
          </View>
          <RowExtras note={note} reminder={reminder} />
        </View>
        <Text style={{ color: colors.muted, fontSize: textSizes.small, marginTop: 4 }}>{item.timeLabel}</Text>
        {isUnread ? <View style={[styles.unreadDot, { backgroundColor: colors.accentInk }]} /> : null}
        <IconButton label="More" icon="more" size={20} color={colors.muted} onPress={onPressMore} />
      </View>
    </LongPressMenu>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  badge: { width: 36, height: 36, borderRadius: 18, marginTop: 4, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, minWidth: 0, paddingVertical: 4 },
  title: { fontSize: textSizes.large, lineHeight: 21 },
  subLine: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 12 },
});
