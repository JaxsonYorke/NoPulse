import { getDatabase } from './database';

export type ItemState = { doneAt?: number; note?: string };

type ItemStateRow = { item_id: string; done_at: number | null; note: string | null };

export async function readAllItemState(): Promise<Record<string, ItemState>> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<ItemStateRow>('SELECT * FROM item_state');
  const stateById: Record<string, ItemState> = {};
  for (const row of rows) {
    const state: ItemState = {};
    if (row.done_at !== null) state.doneAt = row.done_at;
    if (row.note !== null) state.note = row.note;
    stateById[row.item_id] = state;
  }
  return stateById;
}

// An item with no tick and no note has no row, so "nothing marked" leaves nothing behind.
export async function writeItemState(itemId: string, state: ItemState): Promise<void> {
  const database = await getDatabase();
  if (state.doneAt === undefined && !state.note) {
    await database.runAsync('DELETE FROM item_state WHERE item_id = ?', [itemId]);
    return;
  }
  await database.runAsync('INSERT OR REPLACE INTO item_state (item_id, done_at, note) VALUES (?, ?, ?)', [
    itemId,
    state.doneAt ?? null,
    state.note || null,
  ]);
}
