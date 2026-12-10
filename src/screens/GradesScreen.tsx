import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import BottomSheet from '../components/overlays/BottomSheet';
import CenteredMessage from '../components/layout/CenteredMessage';
import { Chip, ChipBar } from '../components/ui/Chip';
import GradeCourseCard from '../components/rows/GradeCourseCard';
import IconButton from '../components/ui/IconButton';
import PopupMenu from '../components/overlays/Menu';
import OfflineNotice from '../components/layout/OfflineNotice';
import PrimaryButton from '../components/ui/PrimaryButton';
import ScreenContainer from '../components/layout/ScreenContainer';
import { GradeCourseSkeleton } from '../components/ui/Skeletons';
import TextButton from '../components/ui/TextButton';
import TopBar from '../components/layout/TopBar';
import FakeDataBanner from '../components/layout/FakeDataBanner';
import { useCourseColours } from '../hooks/useCourseColours';
import { useGradesData } from '../hooks/useGradesData';
import { useTheme } from '../hooks/useTheme';
import { textSizes } from '../utils/theme';

export default function GradesScreen() {
  const { colors } = useTheme();
  const { status, minutesSinceUpdate, gradeCourses } = useGradesData();
  const { getHue } = useCourseColours();
  const [openCourseIds, setOpenCourseIds] = useState<Record<string, boolean>>(() =>
    gradeCourses[0] ? { [gradeCourses[0].course.id]: true } : {},
  );
  // In censor mode a grade is hidden until tapped. Turning the mode off and on again hides them all again.
  const [isCensored, setIsCensored] = useState(false);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [showLetters, setShowLetters] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // Weights typed in by hand, for items where Brightspace gave none. Not saved, and the standing is not recalculated yet.
  const [weightOverrides, setWeightOverrides] = useState<Record<string, number>>({});
  const [weightItemKey, setWeightItemKey] = useState<string | null>(null);
  const [weightDraft, setWeightDraft] = useState('');

  function toggleCensor() {
    setIsCensored((current) => !current);
    setRevealedKeys({});
  }
  function openWeightSheet(itemKey: string) {
    setWeightDraft(weightOverrides[itemKey] !== undefined ? String(weightOverrides[itemKey]) : '');
    setWeightItemKey(itemKey);
  }
  function saveWeight() {
    const value = parseFloat(weightDraft);
    if (weightItemKey !== null && !isNaN(value)) {
      setWeightOverrides((current) => ({ ...current, [weightItemKey]: Math.max(0, Math.min(100, value)) }));
    }
    setWeightItemKey(null);
  }
  function clearWeight() {
    if (weightItemKey !== null) {
      setWeightOverrides((current) => {
        const next = { ...current };
        delete next[weightItemKey];
        return next;
      });
    }
    setWeightItemKey(null);
  }

  function renderContent() {
    if (status === 'loading') {
      return [0, 1, 2, 3].map((index) => <GradeCourseSkeleton key={index} index={index} />);
    }
    if (status === 'error') {
      return (
        <CenteredMessage
          title="Could not load your grades"
          message="Brightspace did not answer. Your saved grades are still safe."
          buttonLabel="Try again"
          onButtonPress={() => undefined}
        />
      );
    }
    if (gradeCourses.length === 0) {
      return (
        <CenteredMessage
          icon="grades"
          title="No grades yet"
          message="Grades show up here when your instructors post them."
        />
      );
    }
    return (
      <>
        {gradeCourses.map((gradeCourse) => (
          <GradeCourseCard
            key={gradeCourse.course.id}
            gradeCourse={gradeCourse}
            hue={getHue(gradeCourse.course)}
            isOpen={!!openCourseIds[gradeCourse.course.id]}
            showLetters={showLetters}
            isCensored={isCensored}
            revealedKeys={revealedKeys}
            weightOverrides={weightOverrides}
            onToggleOpen={() =>
              setOpenCourseIds((current) => ({ ...current, [gradeCourse.course.id]: !current[gradeCourse.course.id] }))
            }
            onReveal={(key) => setRevealedKeys((current) => ({ ...current, [key]: true }))}
            onPressWeight={openWeightSheet}
          />
        ))}
        {status === 'ready' || status === 'offline' ? (
          <Text style={[styles.note, { color: colors.muted }]}>
            Standing uses the weights from Brightspace, plus any you entered. Where a weight is missing it is a plain
            average, marked &quot;estimate&quot;. Final grades from Brightspace appear once released.
          </Text>
        ) : null}
      </>
    );
  }

  return (
    <ScreenContainer>
      <TopBar kind="main" title="Grades" />
      <FakeDataBanner what="THESE GRADES" />
      {status === 'offline' ? (
        <OfflineNotice minutesSinceUpdate={minutesSinceUpdate} onRetry={() => undefined} />
      ) : null}
      <ChipBar trailing={<IconButton label="Options" icon="more" onPress={() => setIsMenuOpen(true)} />}>
        <Chip label="Censor mode" selected={isCensored} onPress={toggleCensor} />
      </ChipBar>
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        {renderContent()}
      </ScrollView>
      <PopupMenu
        low
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        items={[
          { label: 'Censor mode', icon: 'lock', checked: isCensored, onPress: toggleCensor },
          { label: 'Show letter grades', checked: showLetters, onPress: () => setShowLetters((current) => !current) },
        ]}
      />
      <BottomSheet visible={weightItemKey !== null} title="Weight of this item" onClose={() => setWeightItemKey(null)}>
        <Text style={[styles.sheetSub, { color: colors.muted }]}>PERCENT OF THE COURSE GRADE</Text>
        <TextInput
          value={weightDraft}
          onChangeText={setWeightDraft}
          keyboardType="numeric"
          placeholder="For example 20"
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            { backgroundColor: colors.surfaceRaised, borderColor: colors.line, color: colors.text },
          ]}
        />
        <Text style={[styles.sheetNote, { color: colors.muted }]}>
          Brightspace gives the weight for most items. Type one only where it is missing, for example from the syllabus.
        </Text>
        <View style={styles.actions}>
          <TextButton label="Clear" onPress={clearWeight} />
          <TextButton label="Cancel" onPress={() => setWeightItemKey(null)} />
          <PrimaryButton label="Save" onPress={saveWeight} />
        </View>
      </BottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  note: { paddingHorizontal: 16, paddingVertical: 10, fontSize: textSizes.small, lineHeight: 17 },
  sheetSub: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2,
    fontSize: textSizes.small,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  sheetNote: { paddingHorizontal: 16, paddingBottom: 8, fontSize: textSizes.small },
  input: {
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 10,
    fontSize: textSizes.medium,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
});
