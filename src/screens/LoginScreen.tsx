import { useState } from 'react';
import { Button, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';
import { WebView } from 'react-native-webview';

import { brightspaceBaseUrl } from '../api/brightspaceConfig';
import { useSession } from '../hooks/useSession';

const loginPath = '/d2l/login';

// True for a Brightspace page that is not the login page. Plain string checks are used because
// React Native's URL class does not support every property.
function isBrightspacePageAfterLogin(url: string): boolean {
  if (!url.startsWith(`${brightspaceBaseUrl}/`)) {
    return false;
  }
  const path = url.slice(brightspaceBaseUrl.length);
  return !path.startsWith(loginPath);
}

export default function LoginScreen() {
  const { recheck } = useSession();
  const [loadFailed, setLoadFailed] = useState(false);

  if (loadFailed) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorMessage}>The sign-in page could not be loaded.</Text>
        <Button title="Try again" onPress={() => setLoadFailed(false)} />
      </View>
    );
  }

  // Checking only when a Brightspace page other than the login page has finished loading means the
  // session check runs a handful of times instead of on every request. When it finds a session,
  // the navigator replaces this screen with the main screens.
  const handleLoadEnd = (event: { nativeEvent: { url: string } }) => {
    if (isBrightspacePageAfterLogin(event.nativeEvent.url)) {
      recheck();
    }
  };

  // No host allow-list on purpose: Dal sign-in goes through Microsoft's pages and MFA (decision 0010).
  return (
    <WebView
      source={{ uri: `${brightspaceBaseUrl}${loginPath}` }}
      sharedCookiesEnabled
      thirdPartyCookiesEnabled
      domStorageEnabled
      onLoadEnd={handleLoadEnd}
      onError={() => setLoadFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  errorContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorMessage: { fontSize: 16, marginBottom: 16, textAlign: 'center' },
});
