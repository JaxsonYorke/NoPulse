import { buildCourseGrades } from './buildCourseGrades';

describe('buildCourseGrades', () => {
  const rows = buildCourseGrades(
    [
      { id: '1', name: 'Quiz 1', weight: 10 },
      { id: '2', name: 'Essay' },
      { id: '3', name: 'Participation', weight: 5 },
      { id: '4', name: 'Final' },
    ],
    [
      { id: '1', points: 17.5, outOf: 20, hasFeedback: true },
      { id: '3', displayed: 'A-', hasFeedback: false },
    ],
  );

  it('shows points with a percent, or the displayed grade', () => {
    expect(rows.map((row) => row.valueText)).toEqual(['17.5 / 20 · 88%', '', 'A-', '']);
  });

  it('keeps the order, the weights and the feedback flags', () => {
    expect(rows.map((row) => row.weight)).toEqual([10, null, 5, null]);
    expect(rows.map((row) => row.hasFeedback)).toEqual([true, false, false, false]);
  });
});
