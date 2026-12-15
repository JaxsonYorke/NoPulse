import { ContentTopic } from '../types/courseContent';

export type TileKind = 'pdf' | 'sld' | 'doc' | 'xls' | 'img' | 'vid' | 'web' | 'list' | 'task' | 'quiz' | 'chat';

// What a topic looks like in a list (design: the coloured file tile). Brightspace does not say what kind a topic is (the
// ActivityType numbers are unexplained), so this goes by the link: a file extension, another site, or a page.
export function topicKind(topic: ContentTopic): { tile: TileKind; label: string } {
  const url = (topic.url ?? '').split('?')[0].toLowerCase();
  if (!url) return { tile: 'list', label: 'Topic' };
  const extension = /\.([a-z0-9]{2,5})$/.exec(url)?.[1];
  if (extension === 'pdf') return { tile: 'pdf', label: 'PDF' };
  if (extension === 'ppt' || extension === 'pptx') return { tile: 'sld', label: 'Slides' };
  if (extension === 'doc' || extension === 'docx' || extension === 'rtf' || extension === 'txt') {
    return { tile: 'doc', label: 'Document' };
  }
  if (extension === 'xls' || extension === 'xlsx' || extension === 'csv') return { tile: 'xls', label: 'Spreadsheet' };
  if (extension && ['png', 'jpg', 'jpeg', 'gif'].includes(extension)) return { tile: 'img', label: 'Image' };
  if (extension && ['mp4', 'mov', 'mp3', 'm4a', 'wav'].includes(extension)) return { tile: 'vid', label: 'Media' };
  if (/^https?:\/\//.test(url)) return { tile: 'web', label: 'Link' };
  return { tile: 'web', label: 'Page' };
}
