import { parseCourseName } from './parseCourseName';

describe('parseCourseName', () => {
  it('reads the code, title and term from a full Dal name', () => {
    expect(parseCourseName('CSCI1110 - Intro to Computer Science (Sec 1 & 2) - 2024/2025 Fall')).toEqual({
      prefix: 'CSCI',
      code: 'CSCI 1110',
      title: 'Intro to Computer Science',
      term: 'Fall 2024',
    });
  });

  it('puts Winter and Summer in the second year of the academic year', () => {
    expect(parseCourseName('CSCI1120 - Intro to Systems (Sec 02) - 2024/2025 Winter')?.term).toBe('Winter 2025');
    expect(parseCourseName('CSCI2000 - Something (Sec 01) - 2025/2026 Summer')?.term).toBe('Summer 2026');
  });

  it('finds a code written with a space, anywhere in the name', () => {
    const parsed = parseCourseName('Intro to Algorithms CSCI 2110 (Fall 2025)');
    expect(parsed?.code).toBe('CSCI 2110');
    expect(parsed?.term).toBe('');
  });

  it('keeps the name as the title when nothing else is left', () => {
    expect(parseCourseName('CSCI3101')).toEqual({ prefix: 'CSCI', code: 'CSCI 3101', title: 'CSCI3101', term: '' });
  });

  it('returns null when there is no course code', () => {
    expect(parseCourseName('Student Orientation')).toBeNull();
  });
});
