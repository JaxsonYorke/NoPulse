import { StaticScreenProps } from '@react-navigation/native';
import { File, Paths } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import Pdf from 'react-native-pdf';

import CenteredMessage from '../components/layout/CenteredMessage';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import { useTheme } from '../hooks/useTheme';

type Props = StaticScreenProps<{ url: string; title: string }>;

// A PDF from Brightspace shown inside the app. The file is fetched with the person's own sign-in (the same cookies as every
// other request, so only a GET to Brightspace), saved in the phone's cache folder and shown from there. Android's web view
// cannot show a PDF, which is why the topic viewer is not used for these.
export default function PdfViewerScreen({ route }: Props) {
  const { colors } = useTheme();
  const { url, title } = route.params;
  const [fileUri, setFileUri] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    async function download() {
      try {
        const response = await fetch(url, { credentials: 'include' });
        if (!response.ok) throw new Error(`Status ${response.status}`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        // A signed-out session answers 200 with a web page; a real PDF starts with "%PDF".
        if (String.fromCharCode(...bytes.slice(0, 4)) !== '%PDF') throw new Error('Not a PDF');
        const file = new File(Paths.cache, `topic-${Date.now()}.pdf`);
        file.create({ overwrite: true });
        file.write(bytes);
        if (isCurrent) setFileUri(file.uri);
      } catch {
        if (isCurrent) setFailed(true);
      }
    }
    void download();
    return () => {
      isCurrent = false;
    };
  }, [url]);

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
        ) : fileUri ? (
          <Pdf
            source={{ uri: fileUri }}
            style={styles.fill}
            onError={() => setFailed(true)}
            renderActivityIndicator={() => <ActivityIndicator color={colors.muted} />}
          />
        ) : (
          <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.muted} />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
