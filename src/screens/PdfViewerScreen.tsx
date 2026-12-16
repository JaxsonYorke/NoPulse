import { StaticScreenProps } from '@react-navigation/native';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import { readStoredFile, saveStoredFile } from '../files/storedFiles';
import { useTheme } from '../hooks/useTheme';

type Props = StaticScreenProps<{ url: string; title: string; courseId?: string }>;

// Why pdf.js in a web view: Android's own PDF code cannot select text, and the person wants to select and copy. The page
// android/app/src/main/assets/pdfviewer/viewer.html draws each page with a real text layer on top.
const viewerUrl = 'file:///android_asset/pdfviewer/viewer.html';

// Turns the file's bytes into base64 in small pieces, because one huge String.fromCharCode call would overflow.
function toBase64(bytes: Uint8Array) {
  let binary = '';
  for (let start = 0; start < bytes.length; start += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  }
  return btoa(binary);
}

// A PDF from Brightspace shown inside the app. The file is fetched with the person's own sign-in (a plain GET to Brightspace,
// the same cookies as every other request) and handed to the viewer page, which never touches the network.
export default function PdfViewerScreen({ route }: Props) {
  const { colors } = useTheme();
  const { url, title, courseId } = route.params;
  const webView = useRef<ComponentRef<typeof WebView>>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [isViewerReady, setIsViewerReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    async function download() {
      try {
        // A copy kept on the phone opens without the network.
        const kept = courseId ? readStoredFile(courseId, url) : null;
        if (kept) {
          if (isCurrent) setBase64(toBase64(kept));
          return;
        }
        const response = await fetch(url, { credentials: 'include' });
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        // A signed-out session answers 200 with a web page; a real PDF starts with "%PDF".
        if (String.fromCharCode(...bytes.slice(0, 4)) !== '%PDF') throw new Error('Not a PDF');
        if (courseId) saveStoredFile(courseId, url, bytes);
        if (isCurrent) setBase64(toBase64(bytes));
      } catch {
        if (isCurrent) setFailed(true);
      }
    }
    void download();
    return () => {
      isCurrent = false;
    };
  }, [url, courseId]);

  useEffect(() => {
    if (base64 && isViewerReady) webView.current?.injectJavaScript(`window.showPdf(${JSON.stringify(base64)}); true;`);
  }, [base64, isViewerReady]);

  return (
    <ScreenContainer>
      <TopBar kind="pushed" title={title} />
      <View style={[styles.fill, { backgroundColor: colors.background }]}>
        {failed ? (
          <CenteredMessage
            title="Could not open this file"
            message="Brightspace did not give the file. Check your connection, or open it in the browser."
            buttonLabel="Open in browser"
            onButtonPress={() => void Linking.openURL(url)}
          />
        ) : (
          <>
            <WebView
              ref={webView}
              source={{ uri: viewerUrl }}
              originWhitelist={['*']}
              allowFileAccess
              allowFileAccessFromFileURLs
              allowUniversalAccessFromFileURLs
              javaScriptEnabled
              style={styles.fill}
              onMessage={(event) => {
                if (event.nativeEvent.data === 'ready') setIsViewerReady(true);
                if (event.nativeEvent.data === 'error') setFailed(true);
              }}
            />
            {!base64 ? <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.muted} /> : null}
          </>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
