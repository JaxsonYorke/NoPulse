import { topicScreenFor } from './topicScreenFor';

describe('topicScreenFor', () => {
  it('opens a PDF, with or without a query, in the PDF viewer', () => {
    expect(topicScreenFor('https://x/content/enforced/1/Syllabus.pdf')).toBe('PdfViewer');
    expect(topicScreenFor('/content/a/b.PDF?ou=1')).toBe('PdfViewer');
  });
  it('sends everything else to the web view', () => {
    expect(topicScreenFor('/d2l/le/content/1/viewContent/2/View')).toBe('TopicViewer');
    expect(topicScreenFor('/content/slides.pptx')).toBe('TopicViewer');
  });
});
