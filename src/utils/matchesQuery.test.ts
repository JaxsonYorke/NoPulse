import { matchesQuery } from './matchesQuery';

describe('matchesQuery', () => {
  it('needs every word, in any order and case', () => {
    expect(matchesQuery('REPORT progress', 'Progress Report #1', 'CSCI')).toBe(true);
    expect(matchesQuery('report quiz', 'Progress Report #1')).toBe(false);
  });
  it('matches nothing for an empty query', () => {
    expect(matchesQuery('  ', 'anything')).toBe(false);
  });
});
