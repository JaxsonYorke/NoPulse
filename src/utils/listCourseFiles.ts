import { ContentModule } from '../types/courseContent';

// Only real file types count. Brightspace's own links (quick links end in .d2l, pages in .html or .aspx) are not files.
const fileExtensions = new Set([
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'xls',
  'xlsx',
  'csv',
  'txt',
  'rtf',
  'zip',
  'png',
  'jpg',
  'jpeg',
  'gif',
  'mp4',
  'mp3',
  'mov',
  'm4a',
  'wav',
]);

export type CourseFile = {
  id: string;
  name: string;
  extension: string;
  folder: string;
  url: string;
  modifiedAt?: number;
};

// Files in a course, found in its Content: a topic whose link is a Brightspace path that ends in a file extension. Links to other
// sites and topics without a link are not files. Findings T9: file topics carry the file's path in Url (the app cannot tell
// them apart by ActivityType, whose meaning is unknown).
export function listCourseFiles(modules: ContentModule[], folder = ''): CourseFile[] {
  const files: CourseFile[] = [];
  for (const module of modules) {
    const where = folder ? `${folder} / ${module.title}` : module.title;
    for (const topic of module.topics) {
      if (!topic.url || /^https?:\/\//i.test(topic.url)) continue;
      const match = /\.([A-Za-z0-9]{2,5})(?:\?|#|$)/.exec(
        topic.url.split('?')[0] + (topic.url.includes('?') ? '?' : ''),
      );
      if (!match || !fileExtensions.has(match[1].toLowerCase())) continue;
      files.push({
        id: topic.id,
        name: topic.title,
        extension: match[1].toLowerCase(),
        folder: where,
        url: topic.url,
        modifiedAt: topic.modifiedAt,
      });
    }
    files.push(...listCourseFiles(module.modules, where));
  }
  return files;
}
