import { collectPartialQueryResults } from './collectPartialQueryResults';

describe('collectPartialQueryResults', () => {
  it('keeps completed results available while other queries are pending', () => {
    const first = { value: 'ready' };

    expect(
      collectPartialQueryResults([
        { data: first, isPending: false, isError: false },
        { data: undefined, isPending: true, isError: false },
      ]),
    ).toEqual({
      loaded: [{ index: 0, data: first }],
      pendingCount: 1,
      failedCount: 0,
    });
  });

  it('retains the original course index when a later query finishes first', () => {
    const second = { value: 'ready' };

    expect(
      collectPartialQueryResults([
        { data: undefined, isPending: true, isError: false },
        { data: second, isPending: false, isError: false },
      ]),
    ).toEqual({
      loaded: [{ index: 1, data: second }],
      pendingCount: 1,
      failedCount: 0,
    });
  });

  it('keeps existing data and counts only failed queries without data', () => {
    const saved = { value: 'saved' };

    expect(
      collectPartialQueryResults([
        { data: saved, isPending: false, isError: true },
        { data: undefined, isPending: false, isError: true },
      ]),
    ).toEqual({
      loaded: [{ index: 0, data: saved }],
      pendingCount: 0,
      failedCount: 1,
    });
  });
});
