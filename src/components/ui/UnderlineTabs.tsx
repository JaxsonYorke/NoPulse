import { ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';
import Text from './Text';

type UnderlineTabsProps<T extends string> = { tabs: readonly T[]; selected: T; onSelect: (tab: T) => void };

// The row of text tabs under a Course header: the chosen one is in the accent colour with a 3 px accent underline (design:
// .ctabs). It scrolls sideways when the tabs do not fit.
export default function UnderlineTabs<T extends string>({ tabs, selected, onSelect }: UnderlineTabsProps<T>) {
  const { colors } = useTheme();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [positions, setPositions] = useState<Record<string, { x: number; width: number }>>({});
  const [barWidth, setBarWidth] = useState(0);

  // Opening a tab from somewhere else (a "See all" link) can pick one that is off screen, so scroll it into view.
  useEffect(() => {
    const position = positions[selected];
    if (!position || barWidth === 0) return;
    scrollRef.current?.scrollTo({ x: Math.max(0, position.x - (barWidth - position.width) / 2), animated: true });
  }, [selected, positions, barWidth]);

  return (
    <ScrollView
      ref={scrollRef}
      onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.bar, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}
    >
      {tabs.map((tab) => {
        const isSelected = tab === selected;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onLayout={(event) => {
              const { x, width } = event.nativeEvent.layout;
              setPositions((current) => ({ ...current, [tab]: { x, width } }));
            }}
            onPress={() => onSelect(tab)}
            style={[styles.tab, { borderBottomColor: isSelected ? colors.accent : 'transparent' }]}
          >
            <Text
              style={{
                color: isSelected ? colors.accentInk : colors.muted,
                fontSize: textSizes.medium,
                fontWeight: '600',
              }}
            >
              {tab}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: { flexGrow: 0, flexShrink: 0, borderBottomWidth: 1 },
  tab: { paddingHorizontal: 16, paddingVertical: 11, borderBottomWidth: 3 },
});
