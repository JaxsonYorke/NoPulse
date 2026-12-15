import { Linking, Platform } from 'react-native';

// Feedback is a GitHub issue the person writes and sends themself in the browser. Only the app and Android versions are filled in.
export function openFeedbackForm() {
  const body = `\n\n---\nNoPulse 1.0.0, Android ${Platform.Version}`;
  return Linking.openURL(`https://github.com/JaxsonYorke/NoPulse/issues/new?body=${encodeURIComponent(body)}`);
}
