import { useNavigation } from '@react-navigation/native';

import OnboardingScreen from './OnboardingScreen';

// Profile, "Set up the app again": the same guided pages as the first run, closing back to Profile when finished.
export default function SetupAgainScreen() {
  const navigation = useNavigation();
  return <OnboardingScreen onFinished={() => navigation.goBack()} />;
}
