import { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';

type BottomSheetProps = { visible: boolean; title: string; onClose: () => void; children: ReactNode };

// A sheet that slides up over a dimmed screen. Tapping the dim area or the back button closes it.
export default function BottomSheet({ visible, title, onClose, children }: BottomSheetProps) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable
          accessibilityLabel="Close"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={onClose}
        />
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text, borderBottomColor: colors.line }]}>
            {title}
          </Text>
          <ScrollView keyboardShouldPersistTaps="handled">{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingTop: 6, paddingBottom: 20, maxHeight: '78%' },
  title: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    fontWeight: '700',
    fontSize: textSizes.medium,
    borderBottomWidth: 1,
  },
});
