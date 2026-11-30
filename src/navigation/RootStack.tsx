import { createNativeStackNavigator } from '@react-navigation/native-stack';

import CourseScreen from '../screens/CourseScreen';
import LoginScreen from '../screens/LoginScreen';
import { MainTabs } from './MainTabs';

export const RootStack = createNativeStackNavigator({
  // Starts on Main because there is no login yet. Change to 'Login' when login is built.
  initialRouteName: 'Main',
  screens: {
    Login: LoginScreen,
    Main: { screen: MainTabs, options: { headerShown: false } },
    Course: CourseScreen,
  },
});
