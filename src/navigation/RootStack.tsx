import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useIsSignedIn } from '../hooks/useIsSignedIn';
import { useIsSignedOut } from '../hooks/useIsSignedOut';
import CourseScreen from '../screens/CourseScreen';
import LoginScreen from '../screens/LoginScreen';
import { MainTabs } from './MainTabs';

// Each screen's `if` decides whether it exists. When the session check changes, the navigator
// switches between Login and Main by itself, so no screen has to navigate manually.
export const RootStack = createNativeStackNavigator({
  screens: {
    Login: { screen: LoginScreen, if: useIsSignedOut },
    Main: { screen: MainTabs, if: useIsSignedIn, options: { headerShown: false } },
    Course: { screen: CourseScreen, if: useIsSignedIn },
  },
});
