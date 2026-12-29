import { Pressable, StyleSheet, View } from 'react-native';
import Text from '../ui/Text';

import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { useTheme } from '../../hooks/useTheme';
import { GradeCourse } from '../../types/gradeCourse';
import { letterGrade } from '../../utils/letterGrade';
import { courseColour, textSizes } from '../../utils/theme';
import HiddenValue from '../ui/HiddenValue';
import Icon from '../ui/Icon';

type GradeCourseCardProps = {
  gradeCourse: GradeCourse;
  hue: number;
  isOpen: boolean;
  showLetters: boolean;
  isCensored: boolean;
  // Keys (the course id, or an item key) that were tapped to show their value in censor mode.
  revealedKeys: Record<string, boolean>;
  weightOverrides: Record<string, number>;
  onOpenCourse: () => void;
  onToggleOpen: () => void;
  onReveal: (key: string) => void;
  onPressWeight: (itemKey: string) => void;
};

// One course on the Grades screen: the standing with a bar, and when open, each graded item with its weight.
export default function GradeCourseCard({
  gradeCourse,
  hue,
  isOpen,
  showLetters,
  isCensored,
  revealedKeys,
  weightOverrides,
  onOpenCourse,
  onToggleOpen,
  onReveal,
  onPressWeight,
}: GradeCourseCardProps) {
  const { colors } = useTheme();
  const { course, items, percent, isWeighted } = gradeCourse;
  const newCount = items.filter((item) => item.isNew).length;
  const isCourseHidden = isCensored && !revealedKeys[course.id];

  const feedbackRef = useFeedbackTarget('A grades course card');
  return (
    <View
      ref={feedbackRef}
      style={{ backgroundColor: colors.surface, borderBottomColor: colors.line, borderBottomWidth: 1 }}
    >
      <View
      style={styles.head}
      >
        <Pressable onPress={onOpenCourse}>
          <View style={[styles.tile, { backgroundColor: courseColour(hue) }]}>
            <Text style={styles.tileText}>{course.prefix}</Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          onPress={onToggleOpen}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
        >
          <View style={styles.name}>
            <Text numberOfLines={1} style={{ color: colors.text, fontSize: textSizes.large, fontWeight: '700' }}>
              {course.code} · {course.name}
            </Text>
            <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
              {items.filter((item) => item.outOf > 0).length} graded
              {items.some((item) => item.outOf === 0)
                ? ` · ${items.filter((item) => item.outOf === 0).length} letter only, not counted`
                : ''}
              {newCount ? ` · ${newCount} new` : ''}
              {gradeCourse.schemeName ? ` · Scheme: ${gradeCourse.schemeName}` : ''}
            </Text>
          </View>
          <View style={styles.score}>
            <HiddenValue
              isHidden={isCourseHidden}
              onReveal={() => onReveal(course.id)}
              style={{ color: colors.text, fontSize: textSizes.title, fontWeight: '700' }}
            >
              {`${percent}%`}
            </HiddenValue>
            {!isCourseHidden ? (
              <Text style={{ color: colors.muted, fontSize: textSizes.small }}>
                {showLetters ? `${letterGrade(percent)} · ` : ''}
                {isWeighted ? 'weighted' : 'estimate'}
              </Text>
            ) : null}
          </View>
          <Icon name={isOpen ? 'close' : 'forward'} size={18} color={colors.muted} />
        </Pressable>
      </View>
      <View style={[styles.bar, { backgroundColor: colors.surfaceRaised }]}>
        <View style={{ width: `${isCourseHidden ? 0 : percent}%`, height: '100%', backgroundColor: colors.grade }} />
      </View>
      {isOpen ? (
        <View style={styles.items}>
          {items.map((item) => {
            const weight = weightOverrides[item.key] ?? item.weight;
            const isItemHidden = isCensored && !revealedKeys[item.key];
            return (
              <View key={item.key} style={[styles.item, { borderTopColor: colors.line }]}>
                <View style={styles.itemName}>
                  <Text numberOfLines={1} style={{ color: colors.text, fontSize: textSizes.medium, flexShrink: 1 }}>
                    {item.name}
                  </Text>
                  {item.isNew ? (
                    <View style={[styles.newTag, { backgroundColor: colors.accent }]}>
                      <Text style={{ color: colors.accentText, fontSize: 10, fontWeight: '800' }}>NEW</Text>
                    </View>
                  ) : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Weight"
                  onPress={() => onPressWeight(item.key)}
                  style={[styles.weight, { backgroundColor: colors.surfaceRaised }]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      color: weight === null ? colors.accentInk : colors.muted,
                      fontWeight: weight === null ? '700' : '400',
                    }}
                  >
                    {weight === null ? 'Set weight' : `${weight}%`}
                  </Text>
                </Pressable>
                <HiddenValue
                  isHidden={isItemHidden}
                  onReveal={() => onReveal(item.key)}
                  style={{ color: colors.text, fontSize: textSizes.medium, fontWeight: '700' }}
                >
                  {item.letter ??
                    `${item.score} / ${item.outOf}${showLetters ? ` · ${letterGrade(item.percent)}` : ''}`}
                </HiddenValue>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  tile: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  name: { flex: 1, minWidth: 0 },
  score: { alignItems: 'flex-end' },
  bar: { height: 6, borderRadius: 3, marginHorizontal: 16, marginBottom: 12, overflow: 'hidden' },
  items: { paddingHorizontal: 16, paddingBottom: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: 1 },
  itemName: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' },
  newTag: { marginLeft: 6, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6 },
  weight: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
});
