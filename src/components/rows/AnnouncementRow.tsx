import { StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { Announcement } from '../../types/announcement';
import { courseColour, textSizes } from '../../utils/theme';
import Icon from '../ui/Icon';
import IconButton from '../ui/IconButton';
import LongPressMenu from '../overlays/LongPressMenu';
import { MenuItem } from '../overlays/Menu';
import RowExtras from './RowExtras';

type AnnouncementRowProps = {
  announcement: Announcement;
  courseHue: number;
  isUnread: boolean;
  // Pinned by the owner on this phone, as opposed to pinned by the instructor.
  isPinnedByOwner: boolean;
  note?: string;
  reminder?: string;
  menuItems: MenuItem[];
  // In a course's News tab the course is already known, so the dot, code and ⋯ button of the Inbox row are left out (design:
  // CourseNewsScreen), the unread dot sits next to the time, and the compact view hides the preview.
  isInCourse?: boolean;
  isCompact?: boolean;
  onPress: () => void;
  onPressMore: () => void;
};

// One announcement: course dot and code, when, the title, and two lines of the text.
export default function AnnouncementRow({
  announcement,
  courseHue,
  isUnread,
  isPinnedByOwner,
  note,
  reminder,
  menuItems,
  isInCourse = false,
  isCompact = false,
  onPress,
  onPressMore,
}: AnnouncementRowProps) {
  const { colors } = useTheme();
  return (
    <LongPressMenu feedbackName="An announcement row" onPress={onPress} menuItems={menuItems}>
      <View style={[styles.row, { borderBottomColor: colors.line }, isInCourse && { paddingRight: 16 }]}>
        <View style={styles.main}>
          <View style={styles.top}>
            {isInCourse ? null : (
              <>
                <View style={[styles.dot, { backgroundColor: courseColour(courseHue, 45) }]} />
                <Text style={{ color: colors.muted, fontSize: textSizes.small }}>{announcement.course.code}</Text>
              </>
            )}
            {announcement.isPinnedByInstructor ? (
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
                {isInCourse ? 'Pinned by instructor' : '· Pinned by instructor'}
              </Text>
            ) : null}
            {isPinnedByOwner ? (
              <View style={styles.ownerPin}>
                <Icon name="pin" filled size={12} color={colors.accentInk} />
                <Text style={{ color: colors.accentInk, fontSize: 11, fontWeight: '700' }}>Your pin</Text>
              </View>
            ) : null}
            <Text style={[styles.when, { color: colors.muted }]}>{announcement.timeLabel}</Text>
            {isInCourse && isUnread ? (
              <View style={[styles.unreadDot, { backgroundColor: colors.accentInk, marginTop: 0 }]} />
            ) : null}
          </View>
          <Text style={[styles.title, { color: colors.text, fontWeight: isUnread ? '700' : '400' }]}>
            {announcement.title}
          </Text>
          {isCompact ? null : (
            <Text numberOfLines={2} style={{ color: colors.muted, fontSize: textSizes.medium, marginTop: 2 }}>
              {announcement.preview}
            </Text>
          )}
          <RowExtras note={note} reminder={reminder} />
        </View>
        {isInCourse ? null : (
          <>
            {isUnread ? <View style={[styles.unreadDot, { backgroundColor: colors.accentInk }]} /> : null}
            <IconButton label="More" icon="more" size={20} color={colors.muted} onPress={onPressMore} />
          </>
        )}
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
  main: { flex: 1, minWidth: 0, paddingVertical: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  ownerPin: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  when: { marginLeft: 'auto', fontSize: textSizes.small },
  title: { fontSize: textSizes.large, lineHeight: 21, marginTop: 2 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 12 },
});
