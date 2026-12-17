import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { View } from 'react-native';
import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import type { IoniconsIconName } from '@react-native-vector-icons/ionicons/static';

// The design's icon names, mapped to Ionicons. `filled` is used for an active tab, a pinned item and the like.
const icons = {
  back: { outline: 'chevron-back', filled: 'chevron-back' },
  forward: { outline: 'chevron-forward', filled: 'chevron-forward' },
  bell: { outline: 'notifications-outline', filled: 'notifications' },
  person: { outline: 'person-outline', filled: 'person' },
  today: { outline: 'today-outline', filled: 'today' },
  courses: { outline: 'book-outline', filled: 'book' },
  grades: { outline: 'bar-chart-outline', filled: 'bar-chart' },
  inbox: { outline: 'file-tray-outline', filled: 'file-tray' },
  clock: { outline: 'time-outline', filled: 'time' },
  check: { outline: 'checkmark', filled: 'checkmark' },
  news: { outline: 'megaphone-outline', filled: 'megaphone' },
  settings: { outline: 'settings-outline', filled: 'settings' },
  logout: { outline: 'log-out-outline', filled: 'log-out' },
  search: { outline: 'search-outline', filled: 'search' },
  pin: { outline: 'pin-outline', filled: 'pin' },
  offline: { outline: 'cloud-offline-outline', filled: 'cloud-offline' },
  moon: { outline: 'moon-outline', filled: 'moon' },
  info: { outline: 'information-circle-outline', filled: 'information-circle' },
  external: { outline: 'open-outline', filled: 'open' },
  refresh: { outline: 'refresh', filled: 'refresh' },
  filter: { outline: 'filter', filled: 'filter' },
  more: { outline: 'ellipsis-horizontal', filled: 'ellipsis-horizontal' },
  close: { outline: 'close', filled: 'close' },
  school: { outline: 'school-outline', filled: 'school' },
  lock: { outline: 'lock-closed-outline', filled: 'lock-closed' },
  assignment: { outline: 'document-text-outline', filled: 'document-text' },
  quiz: { outline: 'help-circle-outline', filled: 'help-circle' },
  download: { outline: 'download-outline', filled: 'download' },
  forum: { outline: 'chatbubbles-outline', filled: 'chatbubbles' },
} satisfies Record<string, { outline: IoniconsIconName; filled: IoniconsIconName }>;

export type IconName = keyof typeof icons;

type IconProps = { name: IconName; color: string; size?: number; filled?: boolean };

export default function Icon({ name, color, size = 22, filled = false }: IconProps) {
  const feedbackRef = useFeedbackTarget(`The ${name} icon`);
  // The wrapper gives feedback mode something to measure; the icon font draws no view of its own to point at.
  return (
    <View ref={feedbackRef} collapsable={false}>
      <Ionicons name={filled ? icons[name].filled : icons[name].outline} size={size} color={color} />
    </View>
  );
}
