import { StaticScreenProps } from '@react-navigation/native';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import IconButton from '../components/ui/IconButton';
import Icon from '../components/ui/Icon';
import { loadPdfBytes, toBase64 } from '../files/loadPdfBytes';
import { saveFileAndTell } from '../files/saveFileToPhone';
import { useTheme } from '../hooks/useTheme';

type Props = StaticScreenProps<{ url: string; title: string; courseId?: string }>;

// Why pdf.js in a web view: Android's own PDF code cannot select text, and the person wants to select and copy. The page
// android/app/src/main/assets/pdfviewer/viewer.html draws each page with a real text layer on top.
const viewerUrl = 'file:///android_asset/pdfviewer/viewer.html';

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
        const bytes = await loadPdfBytes(url, courseId);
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
      <TopBar
        kind="pushed"
        title={title}
        action={
          <IconButton label="Download to the phone" onPress={() => void saveFileAndTell(url, title, courseId)}>
            <Icon name="download" color={colors.text} />
          </IconButton>
        }
      />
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
