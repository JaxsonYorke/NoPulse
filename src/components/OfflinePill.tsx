import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { queryClient } from '../api/queryClient';
import { useIsOffline } from '../utils/connectionState';

// A small pill over every screen while the phone cannot reach Brightspace. The screens keep showing their saved data.
export default function OfflinePill() {
  const isOffline = useIsOffline();
  const insets = useSafeAreaInsets();

  if (!isOffline) {
    return null;
  }

  return (
    <View style={[styles.wrapper, { top: insets.top + 6 }]} pointerEvents="box-none">
      <View style={styles.pill}>
        <Text style={styles.text}>Offline · showing saved data</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry"
          onPress={() => queryClient.refetchQueries({ type: 'active' })}
          hitSlop={12}
        >
          <Text style={styles.retry}>Retry</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#2b2b2b',
  },
  text: { color: '#ffffff', fontSize: 13 },
  retry: { color: '#ffd400', fontSize: 13, fontWeight: '700' },
});
