import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Text from '../ui/Text';

import { useTheme } from '../../hooks/useTheme';
import { reminderOptions } from '../../utils/reminderOptions';
import { textSizes } from '../../utils/theme';
import BottomSheet from './BottomSheet';
import { IconName } from '../ui/Icon';
import PrimaryButton from '../ui/PrimaryButton';
import SettingsRow from '../rows/SettingsRow';
import TextButton from '../ui/TextButton';

export type SheetAction = { label: string; icon: IconName; onPress: () => void };

type RowSheetProps = {
  // Null keeps the sheet closed. Otherwise it is the row's title, shown at the top.
  title: string | null;
  onClose: () => void;
  // Actions that belong to one kind of row (mark done, pin, change colour), shown first.
  extraActions?: SheetAction[];
  // Give these for rows that can be read or unread. Leave them out for rows that cannot.
  isRead?: boolean;
  onToggleRead?: () => void;
  note?: string;
  reminder?: string;
  onSaveNote: (text: string | null) => void;
  onSetReminder: (label: string | null) => void;
};

// The ⋯ sheet every list row offers: mark read or unread, a personal note, and a reminder. Kept on the phone only.
export default function RowSheet({
  title,
  onClose,
  extraActions = [],
  isRead,
  onToggleRead,
  note,
  reminder,
  onSaveNote,
  onSetReminder,
}: RowSheetProps) {
  const { colors } = useTheme();
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [draft, setDraft] = useState('');

  function close() {
    setIsEditingNote(false);
    onClose();
  }
  function startNote() {
    setDraft(note ?? '');
    setIsEditingNote(true);
  }

  return (
    <BottomSheet visible={title !== null} title={title ?? ''} onClose={close}>
      {isEditingNote ? (
        <View>
          <Text style={[styles.subTitle, { color: colors.muted }]}>YOUR NOTE</Text>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            autoFocus
            placeholder="For example: I need the notes from Sam first"
            placeholderTextColor={colors.muted}
            style={[
              styles.input,
              { backgroundColor: colors.surfaceRaised, borderColor: colors.line, color: colors.text },
            ]}
          />
          <View style={styles.actions}>
            <TextButton label="Cancel" onPress={() => setIsEditingNote(false)} />
            <PrimaryButton
              label="Save note"
              onPress={() => {
                onSaveNote(draft.trim() || null);
                close();
              }}
            />
          </View>
        </View>
      ) : (
        <View>
          {extraActions.map((action) => (
            <SettingsRow
              key={action.label}
              noBorder
              icon={action.icon}
              label={action.label}
              onPress={() => {
                action.onPress();
                close();
              }}
            />
          ))}
          {onToggleRead ? (
            <SettingsRow
              noBorder
              icon={isRead ? 'inbox' : 'check'}
              label={isRead ? 'Mark as unread' : 'Mark as read'}
              onPress={() => {
                onToggleRead();
                close();
              }}
            />
          ) : null}
          <SettingsRow noBorder icon="assignment" label={note ? 'Edit note' : 'Add a note'} onPress={startNote} />
          {note ? (
            <SettingsRow
              noBorder
              icon="close"
              label="Remove note"
              onPress={() => {
                onSaveNote(null);
                close();
              }}
            />
          ) : null}
          <Text style={[styles.subTitle, { color: colors.muted }]}>REMIND ME</Text>
          {reminderOptions.map((option) => (
            <SettingsRow
              key={option}
              noBorder
              icon="clock"
              label={option}
              isSelected={reminder === option}
              onPress={() => {
                onSetReminder(option);
                close();
              }}
            />
          ))}
          {reminder ? (
            <SettingsRow
              noBorder
              icon="close"
              label="Remove reminder"
              onPress={() => {
                onSetReminder(null);
                close();
              }}
            />
          ) : null}
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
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
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, paddingHorizontal: 16 },
});
