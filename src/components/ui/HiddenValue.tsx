import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleProp, TextStyle } from 'react-native';
import Text from './Text';

import { useTheme } from '../../hooks/useTheme';

type HiddenValueProps = {
  isHidden: boolean;
  onReveal: () => void;
  children: ReactNode;
  style?: StyleProp<TextStyle>;
};

// A grade that shows "•••" until it is tapped (censor mode, and new grades in notifications). When it is
// revealed the value pops in. The pop is a plain placeholder for the animation still to be brainstormed.
export default function HiddenValue({ isHidden, onReveal, children, style }: HiddenValueProps) {
  const { colors } = useTheme();
  const [scale] = useState(() => new Animated.Value(1));
  const wasHidden = useRef(isHidden);

  useEffect(() => {
    if (wasHidden.current && !isHidden) {
      scale.setValue(0.6);
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
    }
    wasHidden.current = isHidden;
  }, [isHidden, scale]);

  if (isHidden) {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel="Show value" onPress={onReveal}>
        <Text
          style={[
            style,
            {
              backgroundColor: colors.surfaceRaised,
              color: colors.muted,
              letterSpacing: 2,
              paddingHorizontal: 8,
              borderRadius: 6,
              overflow: 'hidden',
            },
          ]}
        >
          •••
        </Text>
      </Pressable>
    );
  }
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Text style={style}>{children}</Text>
    </Animated.View>
  );
}
