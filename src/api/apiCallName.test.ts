import { apiCallNameFor } from './apiCallName';

describe('apiCallNameFor', () => {
  it('names the kind of request without any numbers from the address', () => {
    expect(apiCallNameFor('le/1.100/442821/dropbox/folders/324515/submissions/')).toBe('assignment submissions');
    expect(apiCallNameFor('le/1.100/442821/dropbox/folders/')).toBe('assignments');
    expect(apiCallNameFor('le/1.100/442821/discussions/forums/9/topics/')).toBe('discussion topics');
    expect(apiCallNameFor('le/1.100/442821/discussions/forums/')).toBe('discussion forums');
    expect(apiCallNameFor('lp/1.64/enrollments/myenrollments/?orgUnitTypeId=3')).toBe('courses');
    expect(apiCallNameFor('le/1.100/442821/grades/values/myGradeValues/')).toBe('grades');
    expect(apiCallNameFor('lp/1.64/users/whoami')).toBe('other');
  });
});
