import { CourseSummary } from '../types/course';
import { buildGradeCourse } from './buildGradeCourse';

const course = { id: '1', name: 'Intro', prefix: 'CSCI', code: 'CSCI 1110', hue: 10 } as CourseSummary;

describe('buildGradeCourse', () => {
  it('lists a letter-only item but leaves it out of the percentage', () => {
    const result = buildGradeCourse(
      course,
      [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ],
      [
        { id: 'a', points: 80, outOf: 100, hasFeedback: false },
        { id: 'b', displayed: 'A-', hasFeedback: false },
      ],
    );
    expect(result?.percent).toBe(80);
    expect(result?.items.map((item) => item.letter)).toEqual([undefined, 'A-']);
  });

  it('weights the marked items and ignores the unmarked', () => {
    const result = buildGradeCourse(
      course,
      [
        { id: 'a', name: 'A', weight: 10 },
        { id: 'b', name: 'B', weight: 30 },
        { id: 'c', name: 'C', weight: 60 },
      ],
      [
        { id: 'a', points: 90, outOf: 100, hasFeedback: false },
        { id: 'b', points: 50, outOf: 100, hasFeedback: false },
      ],
    );
    // (10 * 90 + 30 * 50) / 40 = 60
    expect(result?.percent).toBe(60);
    expect(result?.isWeighted).toBe(true);
    expect(result?.items).toHaveLength(2);
  });

  it('falls back to a plain average when a weight is missing, and uses a typed weight', () => {
    const objects = [
      { id: 'a', name: 'A', weight: 10 },
      { id: 'b', name: 'B' },
    ];
    const values = [
      { id: 'a', points: 80, outOf: 100, hasFeedback: false },
      { id: 'b', points: 40, outOf: 50, hasFeedback: false },
    ];
    expect(buildGradeCourse(course, objects, values)).toMatchObject({ percent: 80, isWeighted: false });
    expect(buildGradeCourse(course, objects, values, { b: 30 })).toMatchObject({ percent: 80, isWeighted: true });
  });

  it('is null when nothing is marked', () => {
    expect(buildGradeCourse(course, [{ id: 'a', name: 'A' }], [])).toBeNull();
  });
});
