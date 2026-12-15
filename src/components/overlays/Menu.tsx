import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';
import Icon, { IconName } from '../ui/Icon';

export type MenuItem = { label: string; onPress: () => void; icon?: IconName; checked?: boolean };

// The white card with the menu entries. Also used by the press-and-hold menu.
export function MenuList({ items, onDone }: { items: MenuItem[]; onDone: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      {items.map((item) => (
        <Pressable
          key={item.label}
          accessibilityRole="menuitem"
          onPress={() => {
            onDone();
            item.onPress();
          }}
          style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.surfaceRaised }]}
        >
          {item.icon ? <Icon name={item.icon} size={20} color={colors.muted} /> : null}
          <Text style={{ color: colors.text, fontSize: textSizes.medium, flex: 1 }}>{item.label}</Text>
          {item.checked ? <Icon name="check" size={20} color={colors.accentInk} /> : null}
        </Pressable>
      ))}
    </View>
  );
}

type PopupMenuProps = {
  visible: boolean;
  items: MenuItem[];
  onClose: () => void;
  // Opens lower when the ⋯ button is under a row of chips instead of directly under the top bar.
  low?: boolean;
};

// A small menu that opens under the top right, over a transparent layer that closes it when tapped.
export default function PopupMenu({ visible, items, onClose, low = false }: PopupMenuProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close menu" style={StyleSheet.absoluteFill} onPress={onClose} />
      <View pointerEvents="box-none" style={[styles.anchor, { top: insets.top + (low ? 100 : 52) }]}>
        <MenuList items={items} onDone={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', right: 8, minWidth: 230 },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 6,
    elevation: 10,
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 10 },
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
  },
});
