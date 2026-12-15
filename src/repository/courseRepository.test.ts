import { Course } from '../types/course';
import { cachedGet } from '../api/cachedGet';
import { applyCoursePrefs, getCourses } from './courseRepository';

// The repository imports the database and the network layer, which need a phone. These tests only use the merge.
jest.mock('../db/coursePrefs', () => ({ readAllCoursePrefs: jest.fn(), writeCoursePrefs: jest.fn() }));
jest.mock('../api/cachedGet', () => ({ cachedGet: jest.fn() }));

const course: Course = {
  id: '1',
  name: 'Intro to Computer Science',
  prefix: 'CSCI',
  code: 'CSCI 1110',
  hue: 10,
  term: 'Fall 2024',
  isPinned: false,
  isHidden: false,
  dueCount: 0,
  unreadCount: 0,
  nextDue: '',
  isPast: false,
  canOpen: true,
};

describe('applyCoursePrefs', () => {
  it('leaves a course alone when nothing was typed', () => {
    const { courses, originals } = applyCoursePrefs([course], {});
    expect(courses[0]).toBe(course);
    expect(originals['1']).toEqual({ title: course.name, code: course.code, term: course.term, isPast: false });
  });

  it('puts a nickname over the title and a typed code over the code', () => {
    const { courses } = applyCoursePrefs([course], { '1': { nickname: 'Intro CS', code: 'COMP 1000' } });
    expect(courses[0]).toMatchObject({ name: 'Intro CS', code: 'COMP 1000', prefix: 'COMP', term: 'Fall 2024' });
  });

  it('uses the typed title when there is no nickname, and the typed term and past status', () => {
    const { courses } = applyCoursePrefs([course], { '1': { title: 'Computing', term: 'Winter 2027', isPast: true } });
    expect(courses[0]).toMatchObject({ name: 'Computing', term: 'Winter 2027', isPast: true });
  });

  it('keeps what Brightspace said as the original', () => {
    const { originals } = applyCoursePrefs([course], { '1': { nickname: 'X' } });
    expect(originals['1'].title).toBe('Intro to Computer Science');
  });

  it('applies the saved colour, pin and hide choices', () => {
    const { courses } = applyCoursePrefs([course], { '1': { hue: 200, isPinned: true, isHidden: true } });
    expect(courses[0]).toMatchObject({ hue: 200, isPinned: true, isHidden: true });
  });
});

describe('getCourses', () => {
  function enrollment(id: number, name: string, canAccess: boolean, typeCode = 'Course Offering') {
    return {
      OrgUnit: { Id: id, Name: name, Type: { Code: typeCode } },
      Access: { IsActive: true, CanAccess: canAccess, ClasslistRoleName: 'Student' },
    };
  }

  it('lists open courses as current and closed ones as past and not openable', async () => {
    (cachedGet as jest.Mock).mockResolvedValue({
      data: {
        Items: [
          enrollment(1, 'CSCI 1110 - Intro 2026/2027 Fall', true),
          enrollment(2, 'CSCI 1100 - Old 2024/2025 Winter', false),
          enrollment(3, 'Some Department', true, 'Department'),
        ],
      },
      fetchedAt: 0,
      fromCache: false,
    });
    const { data } = await getCourses();
    expect(data.map((course) => [course.id, course.isPast, course.canOpen])).toEqual([
      ['1', false, true],
      ['2', true, false],
    ]);
  });

  it("uses Brightspace's own short code when the name has none", async () => {
    (cachedGet as jest.Mock).mockResolvedValue({
      data: {
        Items: [
          {
            OrgUnit: { Id: 5, Name: 'FCS TAs', Code: 'ONLC.FCS.TS', Type: { Code: 'Course Offering' } },
            Access: { IsActive: true, CanAccess: true, ClasslistRoleName: 'Student' },
          },
        ],
      },
      fetchedAt: 0,
      fromCache: false,
    });
    const { data } = await getCourses();
    expect(data[0]).toMatchObject({ code: 'ONLC.FCS.TS', prefix: 'ONLC', term: '' });
  });
});
