import { useEffect, useState } from 'react';
import { Animated, DimensionValue, ViewStyle } from 'react-native';

import { useTheme } from '../../hooks/useTheme';

type SkeletonBoxProps = {
  width?: DimensionValue;
  height?: number;
  // Corner radius. Use half the size for a circle.
  rounding?: number;
  style?: ViewStyle;
};

// One grey placeholder shape that pulses. The pulse is a plain fade, since a moving gradient needs another library.
export default function SkeletonBox({ width = '100%', height = 12, rounding = 6, style }: SkeletonBoxProps) {
  const { colors } = useTheme();
  const [opacity] = useState(() => new Animated.Value(0.5));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 600, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ width, height, borderRadius: rounding, backgroundColor: colors.surfaceRaised, opacity }, style]}
    />
  );
}
