import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../hooks/useTheme';
import { formatAgo } from '../../utils/formatDate';
import { textSizes } from '../../utils/theme';
import Icon from '../ui/Icon';
import TextButton from '../ui/TextButton';

type OfflineNoticeProps = {
  minutesSinceUpdate: number;
  onRetry: () => void;
  // Only "offline" is used by the screens today. The other two are the notice's other states in the design.
  kind?: 'offline' | 'reconnecting' | 'restored';
};

// Decision 0013: a floating pill under the top bar, with a Retry button. Place it inside a ScreenContainer.
export default function OfflineNotice({ minutesSinceUpdate, onRetry, kind = 'offline' }: OfflineNoticeProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const title = kind === 'restored' ? 'Back online' : kind === 'reconnecting' ? 'Reconnecting…' : 'Offline';

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + 60 }]}>
      <View style={[styles.pill, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        {kind === 'reconnecting' ? (
          <ActivityIndicator size="small" color={colors.due} />
        ) : (
          <Icon
            name={kind === 'restored' ? 'check' : 'offline'}
            size={16}
            color={kind === 'restored' ? colors.grade : colors.due}
          />
        )}
        <Text style={{ color: colors.text, fontSize: textSizes.small, fontWeight: '600' }}>
          {title}
          {kind === 'offline' ? ` · saved ${formatAgo(minutesSinceUpdate)}` : ''}
        </Text>
        {kind === 'offline' ? <TextButton small label="Retry" onPress={onRetry} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 3 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
  },
});
