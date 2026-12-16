import { BottomTabBarButtonProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import { View } from 'react-native';

import { useFeedbackTarget } from '../feedback/feedbackTargets';
import TabLabel from '../components/ui/TabLabel';
import Icon, { IconName } from '../components/ui/Icon';
import CoursesScreen from '../screens/CoursesScreen';
import GradesScreen from '../screens/GradesScreen';
import InboxScreen from '../screens/InboxScreen';
import TodayScreen from '../screens/TodayScreen';

// Every main screen draws its own top bar (components/TopBar.tsx), so the navigator's header is off.
// Tab colours come from the navigation theme (see useNavigationTheme).
// The button is wrapped so feedback mode can point at it.
function TabButton({ label, ...props }: BottomTabBarButtonProps & { label: string }) {
  const feedbackRef = useFeedbackTarget(`The ${label} tab`, undefined, true);
  return (
    <View ref={feedbackRef} collapsable={false} style={{ flex: 1 }}>
      <PlatformPressable {...props} />
    </View>
  );
}

function tabOptions(iconName: IconName, label: string) {
  return {
    tabBarButton: (props: BottomTabBarButtonProps) => <TabButton label={label} {...props} />,
    tabBarLabel: ({ color, focused }: { color: string; focused: boolean }) => (
      <TabLabel label={label} color={color} focused={focused} />
    ),
    tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
      <Icon name={iconName} color={color} size={24} filled={focused} />
    ),
  };
}

export const MainTabs = createBottomTabNavigator({
  screenOptions: { headerShown: false },
  screens: {
    Today: { screen: TodayScreen, options: tabOptions('today', 'Today') },
    Courses: { screen: CoursesScreen, options: tabOptions('courses', 'Courses') },
    Grades: { screen: GradesScreen, options: tabOptions('grades', 'Grades') },
    Inbox: { screen: InboxScreen, options: tabOptions('inbox', 'Inbox') },
  },
});
