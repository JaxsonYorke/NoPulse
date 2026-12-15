import { ContentModule } from '../types/courseContent';
import { listCourseFiles } from './listCourseFiles';

const topic = (id: string, title: string, url?: string) => ({
  id,
  title,
  url,
  isUnread: false,
  isBookmarked: false,
  isLocked: false,
});

describe('listCourseFiles', () => {
  it('finds file topics in nested modules and skips pages and external links', () => {
    const modules: ContentModule[] = [
      {
        id: '1',
        title: 'Week 1',
        unreadCount: 0,
        topics: [
          topic('a', 'Slides', '/content/enforced/1/slides.PDF?ou=1'),
          topic('q', 'Quick link', '/d2l/common/quickLink.d2l?ou=1'),
          topic('b', 'Page', '/d2l/le/content/1/viewContent/2/View'),
          topic('c', 'Site', 'https://example.com/file.pdf'),
        ],
        modules: [
          {
            id: '2',
            title: 'Extra',
            unreadCount: 0,
            topics: [topic('d', 'Notes', '/content/enforced/1/n.docx')],
            modules: [],
          },
        ],
      },
    ];
    const files = listCourseFiles(modules);
    expect(files.map((file) => `${file.name}:${file.extension}:${file.folder}`)).toEqual([
      'Slides:pdf:Week 1',
      'Notes:docx:Week 1 / Extra',
    ]);
  });
});
