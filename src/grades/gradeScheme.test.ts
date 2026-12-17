import {
  findSchemeHints,
  GradeScheme,
  parseCourseSchemes,
  parseSchemeCandidates,
  resolveScheme,
  suggestItemIds,
  totalWeight,
} from './gradeScheme';

const csciLines = [
  'Evaluation Criteria',
  '• Assignments ( 100 %)',
  'o Assignments a re due at 23:59 on the following dates:',
  'Assignment | Due | Weight',
  'Progress Report 1 | Oct 02 | 25%',
  'Progress Report 2 | Oct 30 | 25%',
  'Draft Slides & Outline | Nov 13 | 15%',
  'Final Video Presentation | Dec 04 | 35%',
  'o No late submissions will be accepted.',
];

describe('parseSchemeCandidates', () => {
  it('reads the weights table of a real syllabus and ignores dates', () => {
    const candidates = parseSchemeCandidates(csciLines);
    expect(candidates.map((c) => [c.name, c.weight])).toEqual([
      ['Assignments', 100],
      ['Progress Report 1', 25],
      ['Progress Report 2', 25],
      ['Draft Slides & Outline', 15],
      ['Final Video Presentation', 35],
    ]);
    expect(candidates[0].isTotal).toBe(true);
    expect(candidates[1].isTotal).toBe(false);
  });

  it('splits several percents on one line', () => {
    const candidates = parseSchemeCandidates([
      'Grading',
      'Midterm 30% Final exam 40% Assignments (5) 20% Participation 10%',
    ]);
    expect(candidates.map((c) => [c.name, c.weight])).toEqual([
      ['Midterm', 30],
      ['Final exam', 40],
      ['Assignments (5)', 20],
      ['Participation', 10],
    ]);
  });

  it('gives nothing when there are no percents', () => {
    expect(parseSchemeCandidates(['Grading', 'Marks are posted weekly.'])).toEqual([]);
  });
});

describe('findSchemeHints', () => {
  it('finds lines about dropping or replacing marks', () => {
    const hints = findSchemeHints([
      'Grading',
      'Midterm 30%',
      'If your final exam mark is higher than your midterm, the midterm is dropped and the final counts 70%.',
    ]);
    expect(hints).toHaveLength(1);
  });
});

describe('resolveScheme', () => {
  const scheme: GradeScheme = {
    id: 's',
    name: 'Main',
    components: [
      { id: 'a', name: 'Midterm', weight: 30, itemIds: ['m'] },
      { id: 'b', name: 'Quizzes', weight: 20, itemIds: ['q1', 'q2', 'q3'], bestOf: 2 },
      { id: 'c', name: 'Final', weight: 50, itemIds: ['f'] },
    ],
  };

  it('shares a part weight and keeps only the best N marks', () => {
    const result = resolveScheme(scheme, [
      { id: 'm', percent: 70 },
      { id: 'q1', percent: 90 },
      { id: 'q2', percent: 60 },
      { id: 'q3', percent: 80 },
      { id: 'f', percent: null },
      { id: 'other', percent: 50 },
    ]);
    expect(result.weights).toEqual({ m: 30, q1: 10, q3: 10, f: 50 });
    expect([...result.excludedIds].sort()).toEqual(['other', 'q2']);
  });

  it('leaves a part out when its items are not in the course', () => {
    const result = resolveScheme(scheme, [{ id: 'm', percent: 70 }]);
    expect(result.weights).toEqual({ m: 30 });
  });
});

describe('suggestItemIds', () => {
  const items = [
    { id: '1', name: 'Progress Report #1' },
    { id: '2', name: 'Progress Report #2' },
    { id: '3', name: 'Assignment 1' },
    { id: '4', name: 'Assignment 2' },
  ];
  it('matches names with their numbers', () => {
    expect(suggestItemIds('Progress Report 1', items)).toEqual(['1']);
  });
  it('matches a plural generic name', () => {
    expect(suggestItemIds('Assignments', items)).toEqual(['3', '4']);
  });
});

describe('saved schemes', () => {
  it('rejects odd text and totals weights', () => {
    expect(parseCourseSchemes('not json')).toBeNull();
    expect(parseCourseSchemes('{"a":1}')).toBeNull();
    const text = JSON.stringify({
      selectedId: 's',
      schemes: [{ id: 's', name: 'Main', components: [{ id: 'a', name: 'A', weight: 40, itemIds: [] }] }],
    });
    const parsed = parseCourseSchemes(text);
    expect(parsed && totalWeight(parsed.schemes[0])).toBe(40);
  });
});
