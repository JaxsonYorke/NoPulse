import { useState } from 'react';
import { StyleSheet, Switch, TextInput, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { Course, CourseDetails, CoursePrefs } from '../../types/course';
import { textSizes } from '../../utils/theme';
import SettingsRow from '../rows/SettingsRow';
import PrimaryButton from '../ui/PrimaryButton';
import TextButton from '../ui/TextButton';
import BottomSheet from './BottomSheet';

type CourseDetailsSheetProps = {
  // Null keeps the sheet closed.
  course: Course | null;
  original: CourseDetails | undefined;
  prefs: CoursePrefs | undefined;
  onSave: (prefs: CoursePrefs) => void;
  onChangeColour: () => void;
  onClose: () => void;
};

type FieldName = 'nickname' | 'title' | 'code' | 'term';

// Where the owner types their own wording over what Brightspace says for one course (decision 0029). Kept on the phone only.
// A box left empty follows Brightspace. Pin and Hide are in the hold menu, not here.
export default function CourseDetailsSheet({
  course,
  original,
  prefs,
  onSave,
  onChangeColour,
  onClose,
}: CourseDetailsSheetProps) {
  return (
    <BottomSheet visible={course !== null} title="Edit details" onClose={onClose}>
      {course && original ? (
        // Keyed by course so the boxes start from that course's saved values each time the sheet opens.
        <DetailsForm
          key={course.id}
          original={original}
          prefs={prefs ?? {}}
          onSave={onSave}
          onChangeColour={onChangeColour}
          onClose={onClose}
        />
      ) : null}
    </BottomSheet>
  );
}

type DetailsFormProps = {
  original: CourseDetails;
  prefs: CoursePrefs;
  onSave: (prefs: CoursePrefs) => void;
  onChangeColour: () => void;
  onClose: () => void;
};

function DetailsForm({ original, prefs, onSave, onChangeColour, onClose }: DetailsFormProps) {
  const { colors } = useTheme();
  const [text, setText] = useState<Record<FieldName, string>>({
    nickname: prefs.nickname ?? '',
    title: prefs.title ?? '',
    code: prefs.code ?? '',
    term: prefs.term ?? '',
  });
  const [isPast, setIsPast] = useState(prefs.isPast ?? original.isPast);

  function save() {
    const next: CoursePrefs = {};
    (['nickname', 'title', 'code', 'term'] as const).forEach((field) => {
      const value = text[field].trim();
      if (value) {
        next[field] = value;
      }
    });
    // Only an actual change is stored, so a course that Brightspace later moves still follows Brightspace.
    if (isPast !== original.isPast) {
      next.isPast = isPast;
    }
    onSave(next);
    onClose();
  }

  function reset() {
    onSave({});
    onClose();
  }

  function renderField(field: FieldName, label: string, placeholder: string) {
    return (
      <View>
        <Text style={[styles.subTitle, { color: colors.muted }]}>{label}</Text>
        <TextInput
          value={text[field]}
          onChangeText={(value) => setText({ ...text, [field]: value })}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          style={[
            styles.input,
            { backgroundColor: colors.surfaceRaised, borderColor: colors.line, color: colors.text },
          ]}
        />
      </View>
    );
  }

  return (
    <View>
      <Text style={[styles.note, { color: colors.muted }]}>
        Your own wording, kept on this phone. Brightspace is not changed. Leave a box empty to use what Brightspace
        says.
      </Text>
      {renderField('nickname', 'NICKNAME', 'Shown instead of the title, for example Algorithms')}
      {renderField('title', 'TITLE', original.title)}
      {renderField('code', 'COURSE CODE', original.code || 'For example CSCI 1110')}
      {renderField('term', 'TERM', original.term || 'For example Fall 2026')}
      <View style={styles.pastRow}>
        <Text style={{ color: colors.text, fontSize: textSizes.medium, flex: 1 }}>Count this as a past course</Text>
        <Switch value={isPast} onValueChange={setIsPast} />
      </View>
      <SettingsRow noBorder icon="courses" label="Change colour" onPress={onChangeColour} />
      <View style={styles.actions}>
        {Object.keys(prefs).length ? <TextButton label="Use Brightspace's" onPress={reset} /> : null}
        <TextButton label="Cancel" onPress={onClose} />
        <PrimaryButton label="Save" onPress={save} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: 16, paddingTop: 10, fontSize: textSizes.small },
  subTitle: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2,
    fontSize: textSizes.small,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  input: {
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 10,
    fontSize: textSizes.medium,
  },
  pastRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
});
