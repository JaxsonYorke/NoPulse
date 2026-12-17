import { StaticScreenProps, useNavigation } from '@react-navigation/native';
import { useMemo, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Text from '../components/ui/Text';

import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import { Chip, ChipBar } from '../components/ui/Chip';
import GroupTitle from '../components/ui/GroupTitle';
import Icon from '../components/ui/Icon';
import PrimaryButton from '../components/ui/PrimaryButton';
import TextButton from '../components/ui/TextButton';
import {
  CourseSchemes,
  findSchemeHints,
  GradeScheme,
  newId,
  parseSchemeCandidates,
  SchemeComponent,
  suggestItemIds,
  totalWeight,
} from '../grades/gradeScheme';
import { useCourseContent } from '../hooks/useCourseContent';
import { useCourseGrades } from '../hooks/useCourseGrades';
import { useCourseSchemes } from '../hooks/useCourseSchemes';
import { useCoursesData } from '../hooks/useCoursesData';
import { useSyllabusChoice } from '../hooks/useSyllabusChoice';
import { useTheme } from '../hooks/useTheme';
import { findSyllabusFile } from '../syllabus/findSyllabusFile';
import { useSyllabusReader } from '../syllabus/useSyllabusReader';
import { Course } from '../types/course';
import { textSizes } from '../utils/theme';

type Props = StaticScreenProps<{ courseId: string }>;

const emptyScheme = (name: string): GradeScheme => ({ id: newId(), name, components: [] });

export default function GradeSchemeScreen({ route }: Props) {
  const { courses } = useCoursesData();
  const course = courses.find((entry) => entry.id === route.params.courseId);
  if (!course) {
    return (
      <ScreenContainer>
        <TopBar kind="pushed" title="Grading scheme" />
        <CenteredMessage title="Reading your courses" message="One moment." />
      </ScreenContainer>
    );
  }
  return <GradeSchemeEditor course={course} />;
}

// Where a course's grading schemes are made: read the syllabus, review the parts it finds, link each part to Brightspace grade
// items, and keep more than one scheme when the syllabus allows (for example a dropped midterm). Nothing is saved until Save.
function GradeSchemeEditor({ course }: { course: Course }) {
  const { saved, isLoaded } = useCourseSchemes(course.id);
  if (!isLoaded) {
    return (
      <ScreenContainer>
        <TopBar kind="pushed" title="Grading scheme" />
        <CenteredMessage title="Loading" message="One moment." />
      </ScreenContainer>
    );
  }
  return <SchemeEditorBody course={course} initial={saved} />;
}

function SchemeEditorBody({ course, initial }: { course: Course; initial: CourseSchemes | null }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { save } = useCourseSchemes(course.id);
  const { rows } = useCourseGrades(course);
  const { modules } = useCourseContent(course);
  const { chosenUrl } = useSyllabusChoice(course.id);
  const syllabus = useMemo(() => findSyllabusFile(modules, chosenUrl), [modules, chosenUrl]);
  const { reader, read, reading, isReady } = useSyllabusReader(course.id);

  const [draft, setDraft] = useState<CourseSchemes | null>(() => {
    if (initial) return initial;
    const first = emptyScheme('Main scheme');
    return { schemes: [first], selectedId: first.id };
  });

  const items = useMemo(() => rows.map((row) => ({ id: row.id, name: row.name })), [rows]);
  const candidates = useMemo(() => (reading.kind === 'done' ? parseSchemeCandidates(reading.lines) : []), [reading]);
  const hints = useMemo(() => (reading.kind === 'done' ? findSchemeHints(reading.lines) : []), [reading]);

  if (!draft) {
    return (
      <ScreenContainer>
        <TopBar kind="pushed" title="Grading scheme" />
        <CenteredMessage title="Loading" message="One moment." />
      </ScreenContainer>
    );
  }

  const scheme = draft.schemes.find((entry) => entry.id === draft.selectedId) ?? draft.schemes[0];
  const small = { color: colors.muted, fontSize: textSizes.small };
  // A suggestion already added to this scheme is hidden, so Add all cannot create a duplicate.
  const remainingCandidates = candidates.filter(
    (candidate) => !scheme.components.some((part) => part.name === candidate.name && part.weight === candidate.weight),
  );

  function changeScheme(change: (scheme: GradeScheme) => GradeScheme) {
    setDraft((current) =>
      current
        ? { ...current, schemes: current.schemes.map((entry) => (entry.id === scheme.id ? change(entry) : entry)) }
        : current,
    );
  }
  function changeComponent(id: string, change: Partial<SchemeComponent>) {
    changeScheme((entry) => ({
      ...entry,
      components: entry.components.map((part) => (part.id === id ? { ...part, ...change } : part)),
    }));
  }
  function addScheme(copy: boolean) {
    const next: GradeScheme = copy
      ? {
          ...scheme,
          id: newId(),
          name: `${scheme.name} (copy)`,
          components: scheme.components.map((part) => ({ ...part, id: newId() })),
        }
      : emptyScheme(`Scheme ${draft!.schemes.length + 1}`);
    setDraft({ schemes: [...draft!.schemes, next], selectedId: next.id });
  }
  function removeScheme() {
    const rest = draft!.schemes.filter((entry) => entry.id !== scheme.id);
    if (rest.length > 0) setDraft({ schemes: rest, selectedId: rest[0].id });
  }
  function addCandidate(name: string, weight: number) {
    changeScheme((entry) => ({
      ...entry,
      components: [...entry.components, { id: newId(), name, weight, itemIds: suggestItemIds(name, items) }],
    }));
  }
  function addAllCandidates() {
    remainingCandidates
      .filter((candidate) => !candidate.isTotal)
      .forEach((candidate) => addCandidate(candidate.name, candidate.weight));
  }
  async function saveAndClose() {
    await save(draft!);
    navigation.goBack();
  }

  const total = totalWeight(scheme);
  return (
    <ScreenContainer>
      <TopBar kind="pushed" title="Grading scheme" />
      <ChipBar>
        {draft.schemes.map((entry) => (
          <Chip
            key={entry.id}
            label={entry.name || 'Scheme'}
            selected={entry.id === scheme.id}
            onPress={() => setDraft({ ...draft, selectedId: entry.id })}
          />
        ))}
        <Chip label="+ New" selected={false} onPress={() => addScheme(false)} />
      </ChipBar>
      <ScrollView style={{ backgroundColor: colors.background }} keyboardShouldPersistTaps="handled">
        <Text style={[small, styles.pad]}>
          The scheme picked above is the one the Grades pages use for this course. Press Save when you are done.
        </Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={small}>Scheme name</Text>
          <TextInput
            value={scheme.name}
            onChangeText={(name) => changeScheme((entry) => ({ ...entry, name }))}
            style={[styles.input, { color: colors.text, borderColor: colors.line }]}
          />
          <View style={styles.rowButtons}>
            <TextButton small label="Copy as a new scheme" onPress={() => addScheme(true)} />
            {draft.schemes.length > 1 ? (
              <TextButton small label="Delete this scheme" color={colors.danger} onPress={removeScheme} />
            ) : null}
          </View>
        </View>

        <GroupTitle label="Parts of the mark" />
        {scheme.components.length === 0 ? (
          <Text style={[small, styles.pad]}>No parts yet. Read the syllabus below, or add a part by hand.</Text>
        ) : null}
        {scheme.components.map((part) => (
          <ComponentCard
            key={part.id}
            part={part}
            items={items}
            onChange={(change) => changeComponent(part.id, change)}
            onRemove={() =>
              changeScheme((entry) => ({
                ...entry,
                components: entry.components.filter((other) => other.id !== part.id),
              }))
            }
          />
        ))}
        <View style={styles.pad}>
          <TextButton
            label="Add a part by hand"
            onPress={() =>
              changeScheme((entry) => ({
                ...entry,
                components: [...entry.components, { id: newId(), name: '', weight: 0, itemIds: [] }],
              }))
            }
          />
          <Text
            style={{ color: Math.abs(total - 100) <= 0.5 ? colors.muted : colors.danger, fontSize: textSizes.small }}
          >
            Total {total}%
            {Math.abs(total - 100) <= 0.5
              ? ''
              : ' (the parts should add up to 100%, unless a part is not in Brightspace)'}
          </Text>
        </View>

        <GroupTitle label="From the syllabus" />
        <View style={styles.pad}>
          <Text style={small}>
            {syllabus
              ? `Reads ${syllabus.name} on this phone. It only suggests parts; you check each one.`
              : 'No syllabus file found. Choose one from the course menu first.'}
          </Text>
          {syllabus ? (
            <TextButton
              label={reading.kind === 'working' ? 'Reading…' : 'Read the syllabus'}
              onPress={() => {
                if (isReady && reading.kind !== 'working') void read(syllabus);
              }}
            />
          ) : null}
          {reading.kind === 'working' ? <Text style={small}>{reading.message}</Text> : null}
          {reading.kind === 'failed' ? <Text style={{ color: colors.danger }}>{reading.message}</Text> : null}
          {reading.kind === 'done' && reading.lines.length === 0 ? (
            <Text style={{ color: colors.text, fontSize: textSizes.medium }}>
              This PDF has no readable text (it is probably a scan). Add the parts by hand above.
            </Text>
          ) : null}
          {reading.kind === 'done' && reading.lines.length > 0 && candidates.length === 0 ? (
            <Text style={{ color: colors.text, fontSize: textSizes.medium }}>
              No lines with a percent were found. Add the parts by hand above.
            </Text>
          ) : null}
        </View>
        {remainingCandidates.map((candidate, index) => (
          <View
            key={`${index}-${candidate.line}`}
            style={[styles.candidate, { borderColor: colors.line, backgroundColor: colors.surface }]}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: colors.text, fontSize: textSizes.large }}>
                {candidate.name} · {candidate.weight}%{candidate.isTotal ? ' (looks like a total)' : ''}
              </Text>
              <Text numberOfLines={2} style={small}>
                {candidate.line}
              </Text>
            </View>
            <TextButton small label="Add" onPress={() => addCandidate(candidate.name, candidate.weight)} />
          </View>
        ))}
        {remainingCandidates.length > 1 ? (
          <View style={styles.pad}>
            <TextButton label="Add all (except totals)" onPress={addAllCandidates} />
          </View>
        ) : null}
        {hints.length > 0 ? (
          <>
            <GroupTitle label="Lines about other ways to work out the mark" />
            <View style={styles.pad}>
              <Text style={small}>
                These may describe another scheme (a dropped mark, a replaced exam). Use &quot;Copy as a new
                scheme&quot; and edit it.
              </Text>
              {hints.map((hint, index) => (
                <Text key={index} style={{ color: colors.text, fontSize: textSizes.medium, marginTop: 6 }}>
                  {hint}
                </Text>
              ))}
            </View>
          </>
        ) : null}
        <View style={{ height: 24 }} />
      </ScrollView>
      <View
        style={[
          styles.footer,
          { backgroundColor: colors.surface, borderTopColor: colors.line, paddingBottom: 12 + insets.bottom },
        ]}
      >
        <PrimaryButton label="Save" onPress={() => void saveAndClose()} />
      </View>
      {reader}
    </ScreenContainer>
  );
}

// One part of a scheme: its name, weight, the grade items it covers, and an optional "best N".
function ComponentCard({
  part,
  items,
  onChange,
  onRemove,
}: {
  part: SchemeComponent;
  items: { id: string; name: string }[];
  onChange: (change: Partial<SchemeComponent>) => void;
  onRemove: () => void;
}) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const small = { color: colors.muted, fontSize: textSizes.small };
  function toggle(id: string) {
    onChange({
      itemIds: part.itemIds.includes(id) ? part.itemIds.filter((other) => other !== id) : [...part.itemIds, id],
    });
  }
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <View style={styles.partTop}>
        <TextInput
          value={part.name}
          onChangeText={(name) => onChange({ name })}
          placeholder="Name of the part"
          placeholderTextColor={colors.muted}
          style={[styles.input, { flex: 1, color: colors.text, borderColor: colors.line }]}
        />
        <NumberField value={part.weight} suffix="%" onChange={(weight) => onChange({ weight: weight ?? 0 })} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Remove this part"
          onPress={onRemove}
          style={styles.remove}
        >
          <Icon name="close" size={18} color={colors.muted} />
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" onPress={() => setIsOpen(!isOpen)} style={styles.linkRow}>
        <Text style={{ color: colors.accentInk, fontSize: textSizes.medium, fontWeight: '600' }}>
          {part.itemIds.length === 0
            ? 'Not linked to any grade item'
            : `Covers ${part.itemIds.length} grade item${part.itemIds.length === 1 ? '' : 's'}`}
        </Text>
        <Text style={small}>{isOpen ? 'Hide' : 'Choose'}</Text>
      </Pressable>
      {isOpen ? (
        <View>
          {items.length === 0 ? <Text style={small}>This course has no grade items yet.</Text> : null}
          {items.map((item) => {
            const on = part.itemIds.includes(item.id);
            return (
              <Pressable
                key={item.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(item.id)}
                style={styles.itemRow}
              >
                <View
                  style={[
                    styles.box,
                    { borderColor: colors.line, backgroundColor: on ? colors.accent : 'transparent' },
                  ]}
                >
                  {on ? <Icon name="check" size={14} color={colors.accentText} /> : null}
                </View>
                <Text style={{ color: colors.text, fontSize: textSizes.medium, flex: 1 }}>{item.name}</Text>
              </Pressable>
            );
          })}
          <View style={styles.bestRow}>
            <Text style={small}>Count only the best</Text>
            <NumberField
              value={part.bestOf ?? null}
              onChange={(bestOf) => onChange({ bestOf: bestOf && bestOf > 0 ? Math.round(bestOf) : undefined })}
            />
            <Text style={small}>of them (leave empty to count all)</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

// A number box that keeps what is being typed ("2." stays "2.") and reports a number, or null when empty.
function NumberField({
  value,
  onChange,
  suffix,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  suffix?: string;
}) {
  const { colors } = useTheme();
  const [text, setText] = useState(value === null || value === 0 ? '' : String(value));
  return (
    <View style={styles.numberWrap}>
      <TextInput
        value={text}
        keyboardType="decimal-pad"
        onChangeText={(next) => {
          setText(next);
          const parsed = parseFloat(next);
          onChange(next.trim() === '' || isNaN(parsed) ? null : parsed);
        }}
        style={[styles.number, { color: colors.text, borderColor: colors.line }]}
      />
      {suffix ? <Text style={{ color: colors.muted }}>{suffix}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, paddingVertical: 8 },
  card: { marginHorizontal: 12, marginVertical: 6, padding: 12, borderRadius: 12, borderWidth: 1, gap: 6 },
  input: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: textSizes.medium },
  rowButtons: { flexDirection: 'row', flexWrap: 'wrap' },
  partTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  remove: { padding: 6 },
  linkRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  bestRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingTop: 6 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  numberWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  number: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minWidth: 52,
    textAlign: 'right',
  },
  candidate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 12,
    marginVertical: 4,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  footer: { padding: 12, borderTopWidth: 1, alignItems: 'center' },
});
