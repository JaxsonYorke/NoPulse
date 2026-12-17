import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { brightspaceBaseUrl } from '../../api/brightspaceConfig';
import { useTheme } from '../../hooks/useTheme';
import { textSizes } from '../../utils/theme';
import Text from '../ui/Text';

// One of Brightspace's own course tools (Attendance, Class Progress) shown inside the tab. Brightspace gives no data call for
// these at Dal, so the tool's own page is shown with the person's sign-in, like the Topic viewer (decision 0025).
export default function CourseToolView({ path }: { path: string }) {
  const { colors } = useTheme();
  const url = `${brightspaceBaseUrl}${path}`;
  return (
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
      <Text
        style={[styles.note, { color: colors.accentInk, fontSize: textSizes.small }]}
        onPress={() => void Linking.openURL(url)}
      >
        Open in the browser
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  note: { textAlign: 'center', paddingVertical: 10, fontWeight: '700' },
});
