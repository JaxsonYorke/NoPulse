import { Course } from '../types/course';
import { AnnouncementSource, buildAnnouncements, markedUnread } from './buildAnnouncements';

const day = 24 * 60 * 60 * 1000;
const now = Date.parse('2026-12-15T15:00:00Z');
const course = { id: '1', name: 'Intro', prefix: 'CSCI', code: 'CSCI 1110', hue: 10 } as Course;

function source(id: number, daysAgo: number, extra: Partial<AnnouncementSource> = {}): AnnouncementSource {
  return {
    courseId: '1',
    id,
    title: `Title ${id}`,
    body: 'Some  text\n here',
    postedAt: now - daysAgo * day,
    isPinnedByInstructor: false,
    ...extra,
  };
}

describe('buildAnnouncements', () => {
  it('sorts newest first, groups by day and tidies the preview', () => {
    const result = buildAnnouncements([source(1, 20), source(2, 0.1), source(3, 1.2)], [course], {}, now);
    expect(result.map((item) => item.title)).toEqual(['Title 2', 'Title 3', 'Title 1']);
    expect(result.map((item) => item.group)).toEqual(['Today', 'Yesterday', 'Earlier']);
    expect(result[0].preview).toBe('Some text here');
  });

  it('counts an unmarked announcement as unread only while it is recent', () => {
    const result = buildAnnouncements([source(1, 2), source(2, 40)], [course], {}, now);
    expect(result.map((item) => item.isUnread)).toEqual([true, false]);
  });

  it('follows the saved read marks', () => {
    const result = buildAnnouncements(
      [source(1, 2), source(2, 40)],
      [course],
      { 'news:1:1': now, 'news:1:2': markedUnread },
      now,
    );
    expect(result.map((item) => item.isUnread)).toEqual([false, true]);
  });

  it('leaves out other courses and ones not yet posted', () => {
    const result = buildAnnouncements([source(1, 1, { courseId: '9' }), source(2, -1)], [course], {}, now);
    expect(result).toEqual([]);
  });
});
