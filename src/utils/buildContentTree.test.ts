import { buildContentTree } from './buildContentTree';

describe('buildContentTree', () => {
  it('drops hidden items and counts unread topics inside nested modules', () => {
    const tree = buildContentTree([
      {
        id: 1,
        title: 'Week 1',
        topics: [
          { id: 10, title: 'Slides', isUnread: true },
          { id: 11, title: 'Secret', isUnread: true, isHidden: true },
        ],
        modules: [
          { id: 2, title: 'Extras', topics: [{ id: 12, title: 'Reading', isUnread: true }], modules: [] },
          { id: 3, title: 'Hidden', isHidden: true, topics: [{ id: 13, title: 'x', isUnread: true }], modules: [] },
        ],
      },
    ]);
    expect(tree).toHaveLength(1);
    expect(tree[0].topics.map((topic) => topic.title)).toEqual(['Slides']);
    expect(tree[0].modules.map((module) => module.title)).toEqual(['Extras']);
    expect(tree[0].unreadCount).toBe(2);
    expect(tree[0].topics[0]).toMatchObject({ isBookmarked: false, isLocked: false });
  });
});
