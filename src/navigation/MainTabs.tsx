import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import Icon, { IconName } from '../components/ui/Icon';
import CoursesScreen from '../screens/CoursesScreen';
import GradesScreen from '../screens/GradesScreen';
import InboxScreen from '../screens/InboxScreen';
import TodayScreen from '../screens/TodayScreen';

// Every main screen draws its own top bar (components/TopBar.tsx), so the navigator's header is off.
// Tab colours come from the navigation theme (see useNavigationTheme).
function tabOptions(iconName: IconName) {
  return {
    tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
      <Icon name={iconName} color={color} size={24} filled={focused} />
    ),
  };
}

export const MainTabs = createBottomTabNavigator({
  screenOptions: { headerShown: false },
  screens: {
    Today: { screen: TodayScreen, options: tabOptions('today') },
    Courses: { screen: CoursesScreen, options: tabOptions('courses') },
    Grades: { screen: GradesScreen, options: tabOptions('grades') },
    Inbox: { screen: InboxScreen, options: tabOptions('inbox') },
  },
});
