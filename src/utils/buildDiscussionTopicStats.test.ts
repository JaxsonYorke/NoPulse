import { buildDiscussionTopicStats } from './buildDiscussionTopicStats';

const post = (id: string, parentId: string | undefined, isRead: boolean, postedAt?: number) => ({
  id,
  parentId,
  author: 'A',
  text: '',
  postedAt,
  isRead,
});

describe('buildDiscussionTopicStats', () => {
  it('counts threads, posts, unread and the newest time', () => {
    expect(
      buildDiscussionTopicStats([
        post('1', undefined, true, 10),
        post('2', '1', false, 30),
        post('3', undefined, false, 20),
      ]),
    ).toEqual({ threads: 2, posts: 3, unread: 2, lastPostAt: 30 });
  });

  it('is empty for no posts', () => {
    expect(buildDiscussionTopicStats([])).toEqual({ threads: 0, posts: 0, unread: 0, lastPostAt: undefined });
  });
});
