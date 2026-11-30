import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import CoursesScreen from '../screens/CoursesScreen';
import GradesScreen from '../screens/GradesScreen';
import InboxScreen from '../screens/InboxScreen';
import TodayScreen from '../screens/TodayScreen';

export const MainTabs = createBottomTabNavigator({
  screens: {
    Today: TodayScreen,
    Courses: CoursesScreen,
    Grades: GradesScreen,
    Inbox: InboxScreen,
  },
});
