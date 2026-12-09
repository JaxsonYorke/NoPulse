import { useState } from 'react';

// Personal notes and reminders on list rows, by row id. In memory only for now; they will live in the local
// database on the phone. Nothing is ever written to Brightspace.
export function useRowNotes() {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [reminders, setReminders] = useState<Record<string, string>>({});

  function setNote(id: string, text: string | null) {
    setNotes((current) => withValue(current, id, text));
  }
  function setReminder(id: string, label: string | null) {
    setReminders((current) => withValue(current, id, label));
  }
  return { notes, reminders, setNote, setReminder };
}

function withValue(record: Record<string, string>, key: string, value: string | null) {
  const next = { ...record };
  if (value) {
    next[key] = value;
  } else {
    delete next[key];
  }
  return next;
}
