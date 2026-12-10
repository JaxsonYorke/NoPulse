import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { DueItem } from '../../types/dueItem';
import { addDays, formatShortDate } from '../../utils/formatDate';
import { courseColour } from '../../utils/theme';

type TimelineViewProps = {
  items: DueItem[];
  getHue: (item: DueItem) => number;
  onPressItem: (item: DueItem) => void;
};

const daysShown = 14;

// Today's "Timeline" view: the next 14 days side by side, scrolling sideways, one card per item in the course colour.
export default function TimelineView({ items, getHue, onPressItem }: TimelineViewProps) {
  const { colors } = useTheme();
  const today = new Date();
  const overdue = items.filter((item) => item.dayOffset < 0);

  // A plain function and not a component, so the columns are not rebuilt on every render.
  function renderColumn(key: string, label: string, columnItems: DueItem[], isToday: boolean) {
    return (
      <View key={key} style={styles.column}>
        <Text
          style={[
            styles.heading,
            { color: isToday ? colors.accentInk : colors.muted, fontWeight: isToday ? '800' : '700' },
          ]}
        >
          {label.toUpperCase()}
        </Text>
        {columnItems.length === 0 ? <Text style={[styles.empty, { color: colors.muted }]}>Nothing due</Text> : null}
        {columnItems.map((item) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            onPress={() => onPressItem(item)}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.line,
                borderLeftColor: courseColour(getHue(item), 45),
              },
            ]}
          >
            <Text style={{ color: colors.text, fontSize: 13 }}>{item.title}</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
              {item.course.code} · {item.dueTime}
            </Text>
          </Pressable>
        ))}
      </View>
    );
  }

  const days = [];
  for (let offset = 0; offset < daysShown; offset++) {
    const label =
      offset === 0 ? `Today · ${formatShortDate(today).split(', ')[1]}` : formatShortDate(addDays(today, offset));
    days.push(
      renderColumn(
        `day-${offset}`,
        label,
        items.filter((item) => item.dayOffset === offset),
        offset === 0,
      ),
    );
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      {overdue.length ? renderColumn('overdue', 'Overdue', overdue, false) : null}
      {days}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingVertical: 12, alignItems: 'flex-start' },
  column: { width: 156 },
  heading: { fontSize: 12, letterSpacing: 0.5, marginBottom: 8 },
  empty: { fontSize: 12, paddingVertical: 4 },
  card: {
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
});
