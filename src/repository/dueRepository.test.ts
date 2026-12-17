import { z } from 'zod';

import { cachedGet } from '../api/cachedGet';
import { FormatError, HttpError, SignedOutError } from '../api/brightspaceErrors';
import { getSubmissionTimes } from '../brightspaceWeb/pages/submissionHistoryPage';
import { Course } from '../types/course';
import { getDueSources } from './dueRepository';

jest.mock('../api/cachedGet', () => ({ cachedGet: jest.fn() }));
jest.mock('../brightspaceWeb/pages/submissionHistoryPage', () => ({ getSubmissionTimes: jest.fn() }));
jest.mock('../db/apiCache', () => ({ readCache: jest.fn(), writeCache: jest.fn() }));
const mockedGet = cachedGet as jest.MockedFunction<typeof cachedGet>;
const mockedWebTimes = getSubmissionTimes as jest.MockedFunction<typeof getSubmissionTimes>;

const now = Date.parse('2026-12-14T15:00:00Z');
const baseCourse: Course = {
  id: '1',
  name: 'Sample',
  prefix: 'SMPL',
  code: 'SMPL 3101',
  hue: 10,
  term: 'Fall 2026',
  isPinned: false,
  isHidden: false,
  dueCount: 0,
  unreadCount: 0,
  nextDue: '',
  isPast: false,
  canOpen: true,
};

// Answers each path with a fixed body, run through the real schema so a wrong shape would fail here too.
function answer(bodies: Record<string, unknown | Error>) {
  mockedGet.mockImplementation(async (path: string, schema: z.ZodType) => {
    const body = bodies[path];
    if (body instanceof Error) throw body;
    if (body === undefined) throw new Error(`unexpected request: ${path}`);
    return { data: schema.parse(body), fetchedAt: 1000, fromCache: false } as never;
  });
}

describe('getDueSources', () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedWebTimes.mockReset();
    mockedWebTimes.mockResolvedValue([]);
  });

  it("uses a quiz's closing date as its due date when it has no due date", async () => {
    answer({
      'le/1.100/1/dropbox/folders/': [],
      'le/1.100/1/quizzes/': [
        { QuizId: 1, Name: 'Closes only', EndDate: '2026-12-20T04:00:00Z' },
        { QuizId: 2, Name: 'Both', DueDate: '2026-12-18T04:00:00Z', EndDate: '2026-12-30T04:00:00Z' },
        { QuizId: 3, Name: 'Neither' },
      ],
      'le/1.100/1/discussions/forums/': [],
      'le/1.100/1/grades/values/myGradeValues/': [],
      'le/1.100/1/calendar/events/': [],
    });
    const result = await getDueSources([baseCourse], now);
    expect(result.data.map((source) => [source.title, source.dueAt])).toEqual([
      ['Closes only', Date.parse('2026-12-20T04:00:00Z')],
      ['Both', Date.parse('2026-12-18T04:00:00Z')],
    ]);
  });

  it('reads assignments with their submitted date, and quizzes', async () => {
    answer({
      'le/1.100/1/dropbox/folders/': [
        { Id: 5, Name: 'Assignment 3', DueDate: '2026-12-15T03:59:00.000Z', IsHidden: false },
        { Id: 6, Name: 'No due date', DueDate: null },
      ],
      'le/1.100/1/dropbox/folders/5/submissions/': [{ Submissions: [{ SubmissionDate: '2026-12-10T12:00:00Z' }] }],
      'le/1.100/1/quizzes/': { Objects: [{ QuizId: 9, Name: 'Midterm', DueDate: '2026-12-16T15:00:00Z' }], Next: null },
      'le/1.100/1/discussions/forums/': [{ ForumId: 3 }],
      'le/1.100/1/discussions/forums/3/topics/': [
        { TopicId: 4, Name: 'Week 6 post', DueDate: '2026-12-18T15:00:00Z' },
        { TopicId: 5, Name: 'No due date' },
      ],
      'le/1.100/1/grades/values/myGradeValues/': [],
      'le/1.100/1/calendar/events/': [
        { CalendarEventId: 1, Title: 'Guest lecture', StartDateTime: '2026-12-17T14:00:00Z' },
        {
          CalendarEventId: 2,
          Title: 'Assignment 3 due',
          StartDateTime: '2026-12-15T03:59:00Z',
          AssociatedEntity: { AssociatedEntityType: 'D2L.LE.Dropbox.Dropbox' },
        },
      ],
    });
    const result = await getDueSources([baseCourse], now);
    expect(result.data).toEqual([
      {
        id: 'assignment:1:5',
        title: 'Assignment 3',
        type: 'assignment',
        courseId: '1',
        dueAt: Date.parse('2026-12-15T03:59:00Z'),
        submittedAt: Date.parse('2026-12-10T12:00:00Z'),
        isGraded: false,
      },
      { id: 'quiz:1:9', title: 'Midterm', type: 'quiz', courseId: '1', dueAt: Date.parse('2026-12-16T15:00:00Z') },
      {
        id: 'discussion:1:3:4',
        title: 'Week 6 post',
        type: 'discussion',
        courseId: '1',
        dueAt: Date.parse('2026-12-18T15:00:00Z'),
      },
      {
        id: 'event:1:1',
        title: 'Guest lecture',
        type: 'event',
        courseId: '1',
        dueAt: Date.parse('2026-12-17T14:00:00Z'),
      },
    ]);
  });

  it('treats an empty submission list as not submitted', async () => {
    answer({
      'le/1.100/1/dropbox/folders/': [{ Id: 5, Name: 'A', DueDate: '2026-12-15T03:59:00Z' }],
      'le/1.100/1/dropbox/folders/5/submissions/': [{ Submissions: [] }],
      'le/1.100/1/quizzes/': [],
      'le/1.100/1/discussions/forums/': [],
      'le/1.100/1/calendar/events/': [],
      'le/1.100/1/grades/values/myGradeValues/': [],
    });
    expect((await getDueSources([baseCourse], now)).data[0].submittedAt).toBeUndefined();
  });

  it('treats a course that does not allow a tool (403 or 404) as nothing due from it', async () => {
    answer({
      'le/1.100/1/dropbox/folders/': new HttpError(403, 'x'),
      'le/1.100/1/quizzes/': new HttpError(404, 'x'),
      'le/1.100/1/discussions/forums/': [],
      'le/1.100/1/calendar/events/': [],
      'le/1.100/1/grades/values/myGradeValues/': [],
    });
    expect((await getDueSources([baseCourse], now)).data).toEqual([]);
  });

  it('passes on a signed-out error instead of hiding it', async () => {
    answer({
      'le/1.100/1/dropbox/folders/': new SignedOutError('x'),
      'le/1.100/1/quizzes/': [],
      'le/1.100/1/discussions/forums/': [],
      'le/1.100/1/calendar/events/': [],
      'le/1.100/1/grades/values/myGradeValues/': [],
    });
    await expect(getDueSources([baseCourse], now)).rejects.toBeInstanceOf(SignedOutError);
  });

  it('skips hidden, past and closed courses without asking Brightspace', async () => {
    answer({});
    const result = await getDueSources(
      [
        { ...baseCourse, id: '2', isHidden: true },
        { ...baseCourse, id: '3', isPast: true },
        { ...baseCourse, id: '4', canOpen: false },
      ],
      now,
    );
    expect(result.data).toEqual([]);
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it('marks an assignment graded when its grade item has a mark, even if submissions answer 403', async () => {
    answer({
      'le/1.100/1/dropbox/folders/': [{ Id: 5, Name: 'A', DueDate: '2026-12-10T03:59:00Z', GradeItemId: 77 }],
      'le/1.100/1/dropbox/folders/5/submissions/': new HttpError(403, 'x'),
      'le/1.100/1/quizzes/': [],
      'le/1.100/1/discussions/forums/': [],
      'le/1.100/1/calendar/events/': [],
      'le/1.100/1/grades/values/myGradeValues/': [
        { GradeObjectIdentifier: '77', PointsNumerator: 8 },
        { GradeObjectIdentifier: '78', PointsNumerator: null },
      ],
    });
    const result = await getDueSources([baseCourse], now);
    expect(result.data[0]).toMatchObject({ isGraded: true, submittedAt: undefined });
  });

  describe('when the submissions request is refused (403)', () => {
    const refused = {
      'le/1.100/1/dropbox/folders/': [{ Id: 5, Name: 'A', DueDate: '2026-12-10T03:59:00Z' }],
      'le/1.100/1/dropbox/folders/5/submissions/': new HttpError(403, 'x'),
      'le/1.100/1/quizzes/': [],
      'le/1.100/1/discussions/forums/': [],
      'le/1.100/1/calendar/events/': [],
      'le/1.100/1/grades/values/myGradeValues/': [],
    };

    it('reads the latest time from the web submission history page', async () => {
      answer(refused);
      mockedWebTimes.mockResolvedValue([1000, 3000, 2000]);
      const result = await getDueSources([baseCourse], now);
      expect(mockedWebTimes).toHaveBeenCalledWith('1', 5);
      expect(result.data[0].submittedAt).toBe(3000);
    });

    it('answers unknown, and still loads Today, when the page lists nothing or has changed', async () => {
      answer(refused);
      mockedWebTimes.mockResolvedValueOnce([]);
      expect((await getDueSources([baseCourse], now)).data[0].submittedAt).toBeUndefined();
      mockedWebTimes.mockRejectedValueOnce(new FormatError('p', ['table: file submissions']));
      expect((await getDueSources([baseCourse], now)).data[0].submittedAt).toBeUndefined();
    });

    it('does not hide a signed-out session behind the fallback', async () => {
      answer(refused);
      mockedWebTimes.mockRejectedValueOnce(new SignedOutError('x'));
      await expect(getDueSources([baseCourse], now)).rejects.toBeInstanceOf(SignedOutError);
    });
  });
});
