import { ComponentRef, ReactNode, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';
import { MenuItem, MenuList } from './Menu';

type LongPressMenuProps = {
  children: ReactNode;
  onPress: () => void;
  menuItems: MenuItem[];
  // Corner radius of the row when it is lifted, 12 for list rows and 14 for cards.
  liftedRadius?: number;
  // A card draws its own background, so the wrapper stays transparent. `style` can then hold the card's margin.
  isCard?: boolean;
  style?: ViewStyle;
  // What the row is called in feedback mode, a fixed word such as "A course row", never the course shown.
  feedbackName?: string;
};

type HeldBox = { x: number; y: number; width: number; height: number };

const menuItemHeight = 48;

// Press and hold: the row looks pressed straight away. After half a second it lifts above a dimmed screen with a
// small menu next to it. The row is drawn again in the overlay at the same spot, since a modal cannot lift
// something out of the list. Buttons inside the row (the tick, the ⋯) still take their own taps.
export default function LongPressMenu({
  children,
  onPress,
  menuItems,
  liftedRadius = 12,
  isCard = false,
  style,
  feedbackName = 'A row',
}: LongPressMenuProps) {
  const { colors } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const rowRef = useRef<ComponentRef<typeof Pressable>>(null);
  const [heldBox, setHeldBox] = useState<HeldBox | null>(null);
  useFeedbackTarget(feedbackName, rowRef);

  function hold() {
    rowRef.current?.measureInWindow((x, y, width, height) => setHeldBox({ x, y, width, height }));
  }
  function close() {
    setHeldBox(null);
  }

  const menuHeight = menuItems.length * menuItemHeight + 12;
  const opensBelow = heldBox ? heldBox.y + heldBox.height + menuHeight + 24 < windowHeight : true;

  return (
    <>
      <Pressable
        ref={rowRef}
        onPress={onPress}
        onLongPress={hold}
        delayLongPress={500}
        style={({ pressed }) => [
          style,
          { transform: [{ scale: pressed ? 0.985 : 1 }] },
          !isCard && { backgroundColor: pressed ? colors.surfaceRaised : colors.surface },
        ]}
      >
        {children}
      </Pressable>
      <Modal visible={heldBox !== null} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
        <Pressable
          accessibilityLabel="Close menu"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={close}
        />
        {heldBox ? (
          <>
            <View
              pointerEvents="none"
              style={[
                styles.lifted,
                {
                  left: heldBox.x,
                  top: heldBox.y,
                  width: heldBox.width,
                  height: heldBox.height,
                  backgroundColor: isCard ? undefined : colors.surface,
                  borderRadius: liftedRadius,
                },
              ]}
            >
              {children}
            </View>
            <View
              style={[
                styles.menu,
                opensBelow ? { top: heldBox.y + heldBox.height + 12 } : { top: heldBox.y - menuHeight - 12 },
              ]}
            >
              <MenuList items={menuItems} onDone={close} />
            </View>
          </>
        ) : null}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  lifted: {
    position: 'absolute',
    overflow: 'hidden',
    transform: [{ scale: 1.02 }],
    elevation: 12,
    shadowColor: '#000000',
    shadowOpacity: 0.4,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 10 },
  },
  menu: { position: 'absolute', left: 16, minWidth: 236 },
});
