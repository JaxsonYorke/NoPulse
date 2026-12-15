import { buildDiscussionThread } from './buildDiscussionThread';

const post = (id: string, parentId: string | undefined, postedAt: number) => ({
  id,
  parentId,
  author: 'A',
  text: id,
  postedAt,
  isRead: true,
});

describe('buildDiscussionThread', () => {
  it('nests replies under their post, oldest first', () => {
    const result = buildDiscussionThread([
      post('r2', 'a', 5),
      post('b', undefined, 3),
      post('a', undefined, 1),
      post('r1', 'a', 2),
      post('rr', 'r1', 4),
    ]);
    expect(result.map((entry) => `${entry.id}:${entry.depth}`)).toEqual(['a:0', 'r1:1', 'rr:2', 'r2:1', 'b:0']);
  });

  it('shows a post whose parent is missing as a first post', () => {
    expect(buildDiscussionThread([post('x', 'gone', 1)])[0].depth).toBe(0);
  });
});
