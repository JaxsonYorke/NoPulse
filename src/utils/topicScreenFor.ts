// A PDF opens in the app's own PDF viewer; every other Brightspace page or file goes to the web view.
export function topicScreenFor(url: string): 'PdfViewer' | 'TopicViewer' {
  return /\.pdf$/i.test(url.split(/[?#]/)[0]) ? 'PdfViewer' : 'TopicViewer';
}
