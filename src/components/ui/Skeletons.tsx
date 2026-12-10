import { StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { radius } from '../../utils/theme';
import SkeletonBox from './SkeletonBox';

// Loading placeholders. Each has the same shapes and sizes as the real row, so nothing jumps when data arrives.

function TextLines({ first, second, third }: { first: number; second: number; third?: number }) {
  return (
    <View style={styles.lines}>
      <SkeletonBox width={`${first}%`} height={14} />
      <SkeletonBox width={`${second}%`} />
      {third ? <SkeletonBox width={`${third}%`} /> : null}
    </View>
  );
}

export function SkeletonGroupTitle() {
  return <SkeletonBox width={90} style={{ marginTop: 22, marginBottom: 6, marginHorizontal: 16 }} />;
}

// Today: tick circle, title, course and time.
export function TodayRowSkeleton({ index }: { index: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.todayRow, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
      <View style={styles.todayCheck}>
        <SkeletonBox width={20} height={20} rounding={10} />
      </View>
      <View style={styles.todayText}>
        <SkeletonBox width={`${55 + ((index * 13) % 30)}%`} height={14} />
        <SkeletonBox width={`${35 + ((index * 7) % 20)}%`} />
      </View>
    </View>
  );
}

// Notifications: round kind icon, two lines, time.
export function NotificationRowSkeleton({ index }: { index: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
      <SkeletonBox width={36} height={36} rounding={18} />
      <TextLines first={60 + ((index * 13) % 30)} second={40 + ((index * 7) % 20)} />
      <SkeletonBox width={34} style={{ marginTop: 2 }} />
    </View>
  );
}

// Inbox: title, course and date line, two lines of preview. The compact form is not used yet.
export function AnnouncementRowSkeleton({ index }: { index: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
      <TextLines first={75 - ((index * 8) % 25)} second={38} third={90} />
      <SkeletonBox width={34} style={{ marginTop: 2 }} />
    </View>
  );
}

export function CourseCardSkeleton() {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { borderColor: colors.line, backgroundColor: colors.surface }]}>
      <SkeletonBox height={64} rounding={0} />
      <View style={styles.cardBody}>
        <SkeletonBox width="65%" height={16} />
        <SkeletonBox width="40%" />
        <View style={styles.pillRow}>
          <SkeletonBox width={80} height={22} rounding={11} />
          <SkeletonBox width={56} height={22} rounding={11} />
        </View>
      </View>
    </View>
  );
}

export function CourseRowSkeleton({ index }: { index: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.courseRow, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
      <SkeletonBox width={44} height={44} rounding={12} />
      <TextLines first={45 + ((index * 11) % 30)} second={30} />
    </View>
  );
}

export function GradeCourseSkeleton({ index }: { index: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.surface, borderBottomColor: colors.line, borderBottomWidth: 1 }}>
      <View style={styles.gradeHead}>
        <TextLines first={50 + ((index * 9) % 25)} second={30} />
        <View style={styles.gradeScore}>
          <SkeletonBox width={48} height={20} />
          <SkeletonBox width={30} />
        </View>
      </View>
      <View style={{ marginHorizontal: 16, marginBottom: 12 }}>
        <SkeletonBox height={6} rounding={3} />
      </View>
      <View style={{ paddingHorizontal: 16 }}>
        {[0, 1, 2].map((itemIndex) => (
          <View key={itemIndex} style={[styles.gradeItem, { borderTopColor: colors.line }]}>
            <SkeletonBox width={`${40 + (((index + itemIndex) * 19) % 30)}%`} height={14} />
            <SkeletonBox width={36} height={14} style={{ marginLeft: 'auto' }} />
          </View>
        ))}
      </View>
    </View>
  );
}

// Profile: big round picture, name, username, a chip, three settings rows and the sign out button.
export function ProfileSkeleton() {
  const { colors } = useTheme();
  return (
    <View>
      <View style={[styles.profileHead, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
        <SkeletonBox width={88} height={88} rounding={44} />
        <SkeletonBox width="55%" height={20} />
        <SkeletonBox width="35%" />
        <SkeletonBox width={190} height={24} rounding={12} />
      </View>
      <SkeletonGroupTitle />
      {[150, 120, 90].map((width) => (
        <View
          key={width}
          style={[styles.settingsRow, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
        >
          <SkeletonBox width={28} height={28} rounding={14} />
          <SkeletonBox width={width} height={14} />
          <SkeletonBox width={48} style={{ marginLeft: 'auto' }} />
        </View>
      ))}
      <View style={styles.signOut}>
        <SkeletonBox width={140} height={40} rounding={20} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lines: { flex: 1, gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  todayRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderBottomWidth: 1,
  },
  todayCheck: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  todayText: { flex: 1, paddingTop: 10, paddingBottom: 12, paddingRight: 12, gap: 9 },
  card: { marginHorizontal: 16, marginVertical: 12, borderWidth: 1, borderRadius: radius.medium, overflow: 'hidden' },
  cardBody: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 9 },
  pillRow: { flexDirection: 'row', gap: 8 },
  courseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  gradeHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  gradeScore: { alignItems: 'flex-end', gap: 8 },
  gradeItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderTopWidth: 1 },
  profileHead: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 24,
    paddingBottom: 18,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
    borderBottomWidth: 1,
  },
  signOut: { alignItems: 'center', padding: 24 },
});
