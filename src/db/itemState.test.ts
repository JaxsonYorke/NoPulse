import { getDatabase } from './database';
import { readAllItemState, writeItemState } from './itemState';

jest.mock('./database', () => ({ getDatabase: jest.fn() }));

const runAsync = jest.fn();
const getAllAsync = jest.fn();

describe('item state', () => {
  beforeEach(() => {
    runAsync.mockReset();
    getAllAsync.mockReset();
    (getDatabase as jest.Mock).mockResolvedValue({ runAsync, getAllAsync });
  });

  it('reads ticks and notes by item id', async () => {
    getAllAsync.mockResolvedValue([
      { item_id: 'a', done_at: 5, note: null },
      { item_id: 'b', done_at: null, note: 'bring laptop' },
    ]);
    expect(await readAllItemState()).toEqual({ a: { doneAt: 5 }, b: { note: 'bring laptop' } });
  });

  it('saves a tick and a note in one row', async () => {
    await writeItemState('a', { doneAt: 5, note: 'x' });
    expect(runAsync).toHaveBeenCalledWith(expect.stringContaining('INSERT OR REPLACE'), ['a', 5, 'x']);
  });

  it('removes the row when nothing is marked', async () => {
    await writeItemState('a', { doneAt: undefined, note: '' });
    expect(runAsync).toHaveBeenCalledWith(expect.stringContaining('DELETE'), ['a']);
  });
});
