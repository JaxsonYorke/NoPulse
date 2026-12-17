import { StaticScreenProps } from '@react-navigation/native';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';
import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import { useTheme } from '../hooks/useTheme';

type Props = StaticScreenProps<{ url: string; title: string; courseId?: string }>;

// A course page or document opened inside the app with the person's own Brightspace sign-in (decisions D10, T9: pages have
// scripts, so they need a real web view). Like opening the same link in a browser, Brightspace may note the topic as viewed.
// Only Brightspace pages load here; any other link goes to the phone's browser. Android's web view cannot show a PDF itself,
// so a PDF topic will not display until the file viewer is built.
export default function TopicViewerScreen({ route }: Props) {
  const { colors } = useTheme();
  const { url, title } = route.params;
  return (
    <ScreenContainer>
      <TopBar kind="pushed" title={title} />
      <View style={[styles.fill, { backgroundColor: colors.background }]}>
        <WebView
          source={{ uri: url }}
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          startInLoadingState
          renderLoading={() => <ActivityIndicator style={StyleSheet.absoluteFill} color={colors.muted} />}
          onShouldStartLoadWithRequest={(request) => {
            if (request.url.startsWith(brightspaceBaseUrl) || request.url.startsWith('about:')) return true;
            void Linking.openURL(request.url);
            return false;
          }}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
