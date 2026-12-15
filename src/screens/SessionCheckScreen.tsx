import { ActivityIndicator, Button, StyleSheet, View } from 'react-native';
import Text from '../components/ui/Text';

type SessionCheckScreenProps = {
  status: 'checking' | 'error';
  onTryAgain: () => void;
};

// Shown instead of the navigator until the app knows whether the owner is signed in.
export default function SessionCheckScreen({ status, onTryAgain }: SessionCheckScreenProps) {
  if (status === 'checking') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.message}>Could not reach Brightspace</Text>
      <Button title="Try again" onPress={onTryAgain} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  message: { fontSize: 18, marginBottom: 16 },
});
