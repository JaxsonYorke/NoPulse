import { addRecentSearch, parseRecentSearches } from './recentSearches';

describe('addRecentSearch', () => {
  it('puts the newest first and drops a copy that differs only in capitals', () => {
    expect(addRecentSearch(['lab', 'Midterm'], 'midterm')).toEqual(['midterm', 'lab']);
  });
  it('ignores a search shorter than two letters', () => {
    expect(addRecentSearch(['lab'], ' a ')).toEqual(['lab']);
  });
  it('keeps only six', () => {
    expect(addRecentSearch(['a1', 'b2', 'c3', 'd4', 'e5', 'f6'], 'g7')).toEqual(['g7', 'a1', 'b2', 'c3', 'd4', 'e5']);
  });
});

describe('parseRecentSearches', () => {
  it('reads a saved list and survives bad text', () => {
    expect(parseRecentSearches('["lab"]')).toEqual(['lab']);
    expect(parseRecentSearches('{oops')).toEqual([]);
    expect(parseRecentSearches('{"a":1}')).toEqual([]);
    expect(parseRecentSearches(null)).toEqual([]);
  });
});
