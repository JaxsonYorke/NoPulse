import { defaultTarget, whatDoINeed } from './whatDoINeed';

describe('whatDoINeed', () => {
  it('works out the average needed on what is left', () => {
    // 50% of the course is marked at 80%: that is 40 points. An A (85) needs 45 more, from the other 50%, so 90%.
    expect(whatDoINeed([{ weight: 50, percent: 80 }], 100, 'A')).toEqual({ neededPercent: 90, remainingWeight: 50 });
  });

  it('says over 100 when the letter is out of reach, and 0 or less when it is already secure', () => {
    expect(whatDoINeed([{ weight: 90, percent: 60 }], 100, 'A+')?.neededPercent).toBeGreaterThan(100);
    expect(whatDoINeed([{ weight: 90, percent: 95 }], 100, 'B')?.neededPercent).toBeLessThanOrEqual(0);
  });

  it('is null when everything is marked', () => {
    expect(whatDoINeed([{ weight: 100, percent: 80 }], 100, 'A')).toBeNull();
  });

  it('picks the next letter up as the default target', () => {
    expect(defaultTarget(83)).toBe('A');
    expect(defaultTarget(95)).toBe('A+');
    expect(defaultTarget(60)).toBe('B');
  });
});
