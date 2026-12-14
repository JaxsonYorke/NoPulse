import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { DueItem } from '../../types/dueItem';
import { addDays } from '../../utils/formatDate';
import { courseColour, textSizes } from '../../utils/theme';

type CalendarViewProps = {
  items: DueItem[];
  getHue: (item: DueItem) => number;
  // The chosen day, as days from today.
  selectedOffset: number;
  onSelectDay: (offset: number) => void;
};

const weekdayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const weeksShown = 5;

// Today's "Calendar" view: five weeks with a coloured dot per course that has something due. The grid starts on the
// Sunday of this week so the columns match the weekday letters.
export default function CalendarView({ items, getHue, selectedOffset, onSelectDay }: CalendarViewProps) {
  const { colors } = useTheme();
  const today = new Date();
  const firstOffset = -today.getDay();
  const cells = [];

  for (let index = 0; index < weeksShown * 7; index++) {
    const offset = firstOffset + index;
    const hues: number[] = [];
    items
      .filter((item) => item.dayOffset === offset)
      .forEach((item) => {
        const hue = getHue(item);
        if (!hues.includes(hue) && hues.length < 3) {
          hues.push(hue);
        }
      });
    const isToday = offset === 0;
    cells.push(
      <Pressable
        key={offset}
        accessibilityRole="button"
        onPress={() => onSelectDay(offset)}
        style={[styles.day, offset === selectedOffset && { backgroundColor: colors.surfaceRaised }]}
      >
        <View style={[styles.number, isToday && { backgroundColor: colors.accent }]}>
          <Text
            style={{
              fontSize: 13,
              color: isToday ? colors.accentText : colors.text,
              fontWeight: isToday ? '800' : '500',
            }}
          >
            {addDays(today, offset).getDate()}
          </Text>
        </View>
        <View style={styles.dots}>
          {hues.map((hue) => (
            <View key={hue} style={[styles.dot, { backgroundColor: courseColour(hue, 45) }]} />
          ))}
        </View>
      </Pressable>,
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
      <Text style={[styles.heading, { color: colors.text }]}>Next five weeks</Text>
      <View style={styles.grid}>
        {weekdayLetters.map((letter, index) => (
          <Text key={index} style={[styles.weekday, { color: colors.muted }]}>
            {letter}
          </Text>
        ))}
        {cells}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, borderBottomWidth: 1 },
  heading: { paddingHorizontal: 4, paddingBottom: 8, fontSize: textSizes.medium, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 11, paddingVertical: 4 },
  day: { width: `${100 / 7}%`, minHeight: 46, alignItems: 'center', gap: 3, paddingVertical: 4, borderRadius: 10 },
  number: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 2, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 3 },
});
