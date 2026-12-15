import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useNow } from '../../hooks/useNow';
import { useTheme } from '../../hooks/useTheme';
import { DueItem } from '../../types/dueItem';
import { formatHalifaxDayLabel } from '../../utils/halifaxTime';
import { courseColour, textSizes } from '../../utils/theme';
import TextButton from '../ui/TextButton';

type TimelineViewProps = {
  items: DueItem[];
  getHue: (item: DueItem) => number;
  // Ids of items the student has ticked, drawn faded with a line through.
  doneIds: Set<string>;
  onPressItem: (item: DueItem) => void;
  // Whether Today's Past switch is on. Without it, earlier days only hold work that is still overdue, so the note says so.
  isPastOn: boolean;
};

const daysShown = 10;
// Each press of "Show earlier days" goes this far back, up to what Today reads with the Past switch on (90 days).
const earlierStep = 7;
const earlierMax = 90;
const typeLabels = {
  assignment: 'Assignment',
  quiz: 'Quiz',
  discussion: 'Discussion',
  checklist: 'Checklist',
  event: 'Event',
  reminder: 'Reminder',
};

type Slot = { time: string; items: DueItem[] };

// Items due at the same time share one row.
function groupByTime(dayItems: DueItem[]): Slot[] {
  const slots: Slot[] = [];
  for (const item of dayItems) {
    const last = slots[slots.length - 1];
    if (last && last.time === item.dueTime) {
      last.items.push(item);
    } else {
      slots.push({ time: item.dueTime, items: [item] });
    }
  }
  return slots;
}

// Today's "Timeline" view: one vertical list by the clock. Each day has its times down the left, a rail, and the cards due
// at that time, with a red Now line in today (design: Today, "vertical timeline by the clock").
export default function TimelineView({ items, getHue, doneIds, onPressItem, isPastOn }: TimelineViewProps) {
  const { colors } = useTheme();
  const now = useNow();
  const [earlierDays, setEarlierDays] = useState(0);

  function renderCard(item: DueItem) {
    return (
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
            opacity: doneIds.has(item.id) ? 0.5 : 1,
          },
        ]}
      >
        <Text
          style={{
            color: colors.text,
            fontSize: textSizes.medium,
            textDecorationLine: doneIds.has(item.id) ? 'line-through' : 'none',
          }}
        >
          {item.title}
        </Text>
        <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
          {item.course.code} · {typeLabels[item.type]}
        </Text>
      </Pressable>
    );
  }

  function renderRow(key: string, time: string, rowItems: DueItem[], isLate: boolean) {
    return (
      <View key={key} style={styles.row}>
        <Text style={[styles.time, { color: isLate ? colors.danger : colors.muted }]}>{time}</Text>
        <View style={styles.rail}>
          <View style={[styles.railLine, { backgroundColor: colors.line }]} />
          <View style={[styles.railDot, { backgroundColor: colors.surface, borderColor: colors.muted }]} />
        </View>
        <View style={styles.cards}>{rowItems.map(renderCard)}</View>
      </View>
    );
  }

  function renderNowLine(key: string) {
    return (
      <View key={key} style={styles.nowRow}>
        <Text style={[styles.time, { color: colors.danger, fontWeight: '800', paddingTop: 0 }]}>Now</Text>
        <View style={[styles.nowLine, { backgroundColor: colors.danger }]} />
      </View>
    );
  }

  function renderDay(offset: number) {
    const dayItems = items.filter((item) => item.dayOffset === offset && !item.isOverdue);
    const prefix = offset === 0 ? 'Today · ' : offset === 1 ? 'Tomorrow · ' : '';
    const nodes = [];
    // Earlier days with nothing on them are left out, so going back does not add rows of "Nothing due".
    if (dayItems.length === 0 && offset < 0) {
      return null;
    }
    if (dayItems.length === 0 && offset !== 0) {
      nodes.push(
        <Text key="empty" style={[styles.empty, { color: colors.muted }]}>
          Nothing due
        </Text>,
      );
    } else {
      let isNowDrawn = offset !== 0;
      for (const slot of groupByTime(dayItems)) {
        if (!isNowDrawn && slot.items[0].dueAt > now) {
          nodes.push(renderNowLine('now'));
          isNowDrawn = true;
        }
        nodes.push(renderRow(`slot-${slot.time}`, slot.time, slot.items, false));
      }
      if (!isNowDrawn) nodes.push(renderNowLine('now'));
    }
    return (
      <View key={`day-${offset}`} style={styles.day}>
        <Text
          style={[
            styles.heading,
            { color: offset === 0 ? colors.accentInk : colors.muted, fontWeight: offset === 0 ? '800' : '700' },
          ]}
        >
          {`${prefix}${formatHalifaxDayLabel(offset, now)}`.toUpperCase()}
        </Text>
        {nodes}
      </View>
    );
  }

  // Unfinished late work, with how late each is down the left ("10 days").
  const overdue = items.filter((item) => item.isOverdue);

  const earlierOffsets = Array.from({ length: earlierDays }, (_, index) => index - earlierDays);
  const hasEarlierItems = earlierOffsets.some((offset) =>
    items.some((item) => item.dayOffset === offset && !item.isOverdue),
  );

  return (
    <View>
      {earlierDays < earlierMax ? (
        <TextButton label="Show earlier days" onPress={() => setEarlierDays((days) => days + earlierStep)} />
      ) : null}
      {earlierDays > 0 && !hasEarlierItems ? (
        <Text style={[styles.empty, { color: colors.muted, marginLeft: 16 }]}>
          {isPastOn ? 'Nothing in these days.' : 'Nothing in these days. Turn on Past to include finished work.'}
        </Text>
      ) : null}
      {earlierOffsets.map(renderDay)}
      {overdue.length > 0 ? (
        <View style={styles.day}>
          <Text style={[styles.heading, { color: colors.muted, fontWeight: '700' }]}>OVERDUE</Text>
          {overdue.map((item) => renderRow(`late-${item.id}`, item.dueLabel.replace(' ago', ''), [item], true))}
        </View>
      ) : null}
      {Array.from({ length: daysShown }, (_, offset) => renderDay(offset))}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  heading: { fontSize: textSizes.small, letterSpacing: 0.5, marginTop: 8, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  time: { width: 66, paddingTop: 10, fontSize: textSizes.small, textAlign: 'right', fontWeight: '600' },
  rail: { width: 14 },
  railLine: { position: 'absolute', left: 6, top: 0, bottom: 0, width: 2 },
  railDot: { position: 'absolute', left: 2, top: 14, width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  cards: { flex: 1, paddingVertical: 4, gap: 6 },
  card: { borderWidth: 1, borderLeftWidth: 4, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  nowRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginVertical: 2 },
  nowLine: { flex: 1, height: 2, borderRadius: 1 },
  empty: { marginLeft: 88, fontSize: textSizes.small, paddingTop: 2, paddingBottom: 8 },
});
