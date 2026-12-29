import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useIsSignedIn } from '../hooks/useIsSignedIn';
import { useIsSignedOut } from '../hooks/useIsSignedOut';
import { useNeedsOnboarding } from '../hooks/useNeedsOnboarding';
import { useDebugMode } from '../hooks/useDebugMode';
import AboutScreen from '../screens/AboutScreen';
import AnalyticsTestScreen from '../screens/AnalyticsTestScreen';
import AppearanceScreen from '../screens/AppearanceScreen';
import AnnouncementScreen from '../screens/AnnouncementScreen';
import AssignmentScreen from '../screens/AssignmentScreen';
import CourseScreen from '../screens/CourseScreen';
import DiscussionTopicScreen from '../screens/DiscussionTopicScreen';
import LicensesScreen from '../screens/LicensesScreen';
import FeedbackScreen from '../screens/FeedbackScreen';
import TopicViewerScreen from '../screens/TopicViewerScreen';
import PdfViewerScreen from '../screens/PdfViewerScreen';
import SearchScreen from '../screens/SearchScreen';
import CalendarSyncScreen from '../screens/CalendarSyncScreen';
import UpdateScreen from '../screens/UpdateScreen';
import DataCheckScreen from '../screens/DataCheckScreen';
import GradeSchemeScreen from '../screens/GradeSchemeScreen';
import SyllabusPickerScreen from '../screens/SyllabusPickerScreen';
import SyllabusDebugScreen from '../screens/SyllabusDebugScreen';
import DownloadsScreen from '../screens/DownloadsScreen';
import YourDataScreen from '../screens/YourDataScreen';
import GpaScreen from '../screens/GpaScreen';
import SetupAgainScreen from '../screens/SetupAgainScreen';
import LoginScreen from '../screens/LoginScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import NotificationSettingsScreen from '../screens/NotificationSettingsScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import SessionLogScreen from '../screens/SessionLogScreen';
import RequestLogScreen from '../screens/RequestLogScreen';
import RemindersScreen from '../screens/RemindersScreen';
import PrivacyScreen from '../screens/PrivacyScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { MainTabs } from './MainTabs';

function useCanOpenRequestLog() {
  const isSignedIn = useIsSignedIn();
  const isDebugMode = useDebugMode();
  return isSignedIn && isDebugMode;
}

// Each screen's `if` decides whether it exists. When the session check changes, the navigator
// switches between Login and Main by itself, so no screen has to navigate manually.
// The pushed screens draw their own top bar with a back arrow, so their native header is off.
export const RootStack = createNativeStackNavigator({
  screens: {
    Login: { screen: LoginScreen, if: useIsSignedOut },
    // First, so a signed-in person who has not answered yet lands here. Answering removes it and the app opens.
    Onboarding: { screen: OnboardingScreen, if: useNeedsOnboarding, options: { headerShown: false } },
    Main: { screen: MainTabs, if: useIsSignedIn, options: { headerShown: false } },
    Course: { screen: CourseScreen, if: useIsSignedIn, options: { headerShown: false } },
    DiscussionTopic: { screen: DiscussionTopicScreen, if: useIsSignedIn, options: { headerShown: false } },
    Announcement: { screen: AnnouncementScreen, if: useIsSignedIn, options: { headerShown: false } },
    Assignment: { screen: AssignmentScreen, if: useIsSignedIn, options: { headerShown: false } },
    Licenses: { screen: LicensesScreen, if: useIsSignedIn, options: { headerShown: false } },
    Feedback: { screen: FeedbackScreen, if: useIsSignedIn, options: { headerShown: false } },
    PdfViewer: { screen: PdfViewerScreen, if: useIsSignedIn, options: { headerShown: false } },
    TopicViewer: { screen: TopicViewerScreen, if: useIsSignedIn, options: { headerShown: false } },
    Search: { screen: SearchScreen, if: useIsSignedIn, options: { headerShown: false } },
    CalendarSync: { screen: CalendarSyncScreen, if: useIsSignedIn, options: { headerShown: false } },
    Update: { screen: UpdateScreen, if: useIsSignedIn, options: { headerShown: false } },
    DataCheck: { screen: DataCheckScreen, if: useIsSignedIn, options: { headerShown: false } },
    GradeScheme: { screen: GradeSchemeScreen, if: useIsSignedIn, options: { headerShown: false } },
    SyllabusPicker: { screen: SyllabusPickerScreen, if: useIsSignedIn, options: { headerShown: false } },
    SyllabusDebug: { screen: SyllabusDebugScreen, if: useIsSignedIn, options: { headerShown: false } },
    Downloads: { screen: DownloadsScreen, if: useIsSignedIn, options: { headerShown: false } },
    YourData: { screen: YourDataScreen, if: useIsSignedIn, options: { headerShown: false } },
    Gpa: { screen: GpaScreen, if: useIsSignedIn, options: { headerShown: false } },
    SetupAgain: { screen: SetupAgainScreen, if: useIsSignedIn, options: { headerShown: false } },
    Notifications: { screen: NotificationsScreen, if: useIsSignedIn, options: { headerShown: false } },
    Profile: { screen: ProfileScreen, if: useIsSignedIn, options: { headerShown: false } },
    NotificationSettings: { screen: NotificationSettingsScreen, if: useIsSignedIn, options: { headerShown: false } },
    Appearance: { screen: AppearanceScreen, if: useIsSignedIn, options: { headerShown: false } },
    SessionLog: { screen: SessionLogScreen, if: useIsSignedIn, options: { headerShown: false } },
    RequestLog: { screen: RequestLogScreen, if: useCanOpenRequestLog, options: { headerShown: false } },
    Reminders: { screen: RemindersScreen, if: useIsSignedIn, options: { headerShown: false } },
    Privacy: { screen: PrivacyScreen, if: useIsSignedIn, options: { headerShown: false } },
    AnalyticsTest: { screen: AnalyticsTestScreen, if: useIsSignedIn, options: { headerShown: false } },
    About: { screen: AboutScreen, if: useIsSignedIn, options: { headerShown: false } },
  },
});
