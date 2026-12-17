import { gradePointAverage, pointsFor, stepLetter } from './gradePoints';

describe('gradePoints', () => {
  it('weights by credit hours', () => {
    // (3 * 4.0 + 6 * 3.0) / 9 = 3.333...
    const average = gradePointAverage([
      { credit: 3, letter: 'A' },
      { credit: 6, letter: 'B' },
    ]);
    expect(average).toBeCloseTo(3.333, 2);
  });
  it('is null with no credits', () => {
    expect(gradePointAverage([])).toBeNull();
  });
  it('steps along the scale and stops at the ends', () => {
    expect(stepLetter('B', -1)).toBe('B+');
    expect(stepLetter('A+', -1)).toBe('A+');
    expect(stepLetter('F', 1)).toBe('F');
    expect(pointsFor('A+')).toBe(4.3);
  });
});
