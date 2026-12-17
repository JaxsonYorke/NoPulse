import { instructorNames } from './instructorNames';

describe('instructorNames', () => {
  it('keeps only instructors, with their names', () => {
    expect(
      instructorNames([
        { DisplayName: 'Ada Lovelace', ClasslistRoleDisplayName: 'Instructor' },
        { DisplayName: 'A Student', ClasslistRoleDisplayName: 'Student' },
        { DisplayName: 'A TA', ClasslistRoleDisplayName: 'TA Full' },
        { DisplayName: ' Alan Turing ', ClasslistRoleDisplayName: 'instructor' },
        { DisplayName: 'Hopper, Grace', ClasslistRoleDisplayName: 'Instructor' },
        { DisplayName: null, ClasslistRoleDisplayName: 'Instructor' },
      ]),
    ).toEqual(['Ada Lovelace', 'Alan Turing', 'Grace Hopper']);
  });
});
