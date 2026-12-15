import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ItemState, readAllItemState, writeItemState } from '../db/itemState';
import { trackFeature } from '../api/analytics';

const queryKey = ['itemState'];
const noState: Record<string, ItemState> = {};

// The student's done ticks and personal notes on due items, saved on the phone. The screen updates at once and the
// database write follows; a failed write is put right by reading the database again.
export function useItemState() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey, queryFn: readAllItemState, staleTime: Infinity });
  const stateById = query.data ?? noState;

  async function change(itemId: string, next: ItemState) {
    queryClient.setQueryData<Record<string, ItemState>>(queryKey, (current) => ({ ...current, [itemId]: next }));
    try {
      await writeItemState(itemId, next);
    } finally {
      await queryClient.invalidateQueries({ queryKey });
    }
  }

  function toggleDone(itemId: string) {
    const current = stateById[itemId] ?? {};
    const isDone = current.doneAt !== undefined;
    trackFeature(isDone ? 'item marked not done' : 'item marked done');
    return change(itemId, { ...current, doneAt: isDone ? undefined : Date.now() });
  }

  function setNote(itemId: string, text: string | null) {
    const current = stateById[itemId] ?? {};
    trackFeature(text ? 'note saved' : 'note removed');
    return change(itemId, { ...current, note: text || undefined });
  }

  // For other kinds of mark kept in the same table (an announcement's read mark, for example).
  function setState(itemId: string, next: ItemState) {
    const current = stateById[itemId] ?? {};
    return change(itemId, { ...current, ...next });
  }

  return { stateById, toggleDone, setNote, setState };
}
