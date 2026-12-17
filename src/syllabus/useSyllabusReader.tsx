import { ComponentRef, ReactElement, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import { loadPdfBytes, toBase64 } from '../files/loadPdfBytes';
import { CourseFile } from '../utils/listCourseFiles';
import { extractorScript } from './extractorScript';

const viewerUrl = 'file:///android_asset/pdfviewer/viewer.html';

export type SyllabusReading =
  | { kind: 'idle' }
  | { kind: 'working'; message: string }
  | { kind: 'done'; lines: string[]; pages: number }
  | { kind: 'failed'; message: string };

// Reads the text of a course PDF on the phone, in the same hidden pdf.js page the PDF viewer uses. Render `reader` once somewhere
// on the screen (it is one pixel and invisible), then call `read(file)`. Nothing is sent anywhere.
export function useSyllabusReader(courseId: string): {
  reader: ReactElement;
  read: (file: CourseFile) => Promise<void>;
  reading: SyllabusReading;
  isReady: boolean;
} {
  const webView = useRef<ComponentRef<typeof WebView>>(null);
  const [isReady, setIsReady] = useState(false);
  const [reading, setReading] = useState<SyllabusReading>({ kind: 'idle' });

  async function read(file: CourseFile) {
    setReading({ kind: 'working', message: 'Loading the file…' });
    try {
      const url = file.url.startsWith('/') ? `${brightspaceBaseUrl}${file.url}` : file.url;
      const bytes = await loadPdfBytes(url, courseId);
      setReading({ kind: 'working', message: 'Reading the text…' });
      webView.current?.injectJavaScript(extractorScript(toBase64(bytes)));
    } catch {
      setReading({ kind: 'failed', message: 'The file could not be loaded.' });
    }
  }

  const reader = (
    <WebView
      ref={webView}
      source={{ uri: viewerUrl }}
      originWhitelist={['*']}
      allowFileAccess
      allowFileAccessFromFileURLs
      allowUniversalAccessFromFileURLs
      javaScriptEnabled
      style={styles.hidden}
      onMessage={(event) => {
        const data = event.nativeEvent.data;
        if (data === 'ready') setIsReady(true);
        if (data.startsWith('text:')) {
          const parsed = JSON.parse(data.slice(5)) as { pages: number; lines: string[] };
          setReading({ kind: 'done', lines: parsed.lines, pages: parsed.pages });
        }
        if (data.startsWith('texterror:')) setReading({ kind: 'failed', message: 'The text could not be read.' });
      }}
    />
  );
  return { reader, read, reading, isReady };
}

// Absolute, so the invisible page takes no room in the screen's layout.
const styles = StyleSheet.create({ hidden: { position: 'absolute', height: 1, width: 1, opacity: 0 } });
