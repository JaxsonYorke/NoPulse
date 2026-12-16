import { createStaticNavigation, StaticParamList, useNavigationContainerRef } from '@react-navigation/native';

import { trackScreen } from '../api/analytics';
import { isScreenName } from '../api/analyticsEvents';
import { useIsSignedIn } from '../hooks/useIsSignedIn';
import { useNavigationTheme } from '../hooks/useTheme';
import { useOpenOnNotificationTap } from '../hooks/useOpenOnNotificationTap';
import { useLoadAppearanceChoices } from '../hooks/useAppearanceChoices';
import { useApplyThemeChoice } from '../hooks/useThemeChoice';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FeedbackModeProvider } from '../feedback/FeedbackMode';
import { RootStack } from './RootStack';

const StaticNavigation = createStaticNavigation(RootStack);

// A small wrapper so the navigator uses the design's colours (light and dark). App.tsx still renders <Navigation />.
export function Navigation() {
  const isSignedIn = useIsSignedIn();
  useApplyThemeChoice(isSignedIn);
  useLoadAppearanceChoices(isSignedIn);
  const navigationRef = useNavigationContainerRef();
  const openLaunchNotification = useOpenOnNotificationTap(navigationRef, isSignedIn);
  return (
    <SafeAreaProvider>
      <FeedbackModeProvider
        getScreenName={() => navigationRef.getCurrentRoute()?.name}
        onGoToFeedbackScreen={() => navigationRef.navigate('Feedback')}
      >
        <StaticNavigation
          // The static navigator's ref prop is typed for a plain param list, not the app's route list; it is the same object.
          ref={navigationRef as never}
          theme={useNavigationTheme()}
          onStateChange={countScreen}
          onReady={openLaunchNotification}
        />
      </FeedbackModeProvider>
    </SafeAreaProvider>
  );
}

type RouteState = { index?: number; routes: { name: string; state?: RouteState }[] };

// The name of the screen in front, following nested navigators (for example the tabs inside Main).
function frontScreenName(state: RouteState): string {
  const route = state.routes[state.index ?? state.routes.length - 1];
  return route.state ? frontScreenName(route.state) : route.name;
}

let lastScreenName: string | undefined;

// Only the screen's name is sent, never its parameters (they hold course ids). Nothing is sent unless the person allowed it.
function countScreen(state: RouteState | undefined) {
  if (!state) {
    return;
  }
  const screenName = frontScreenName(state);
  if (screenName !== lastScreenName) {
    lastScreenName = screenName;
    if (isScreenName(screenName)) {
      trackScreen(screenName);
    }
  }
}

// This makes route names type-checked everywhere (for example in navigation.navigate('Course')).
type RootStackParamList = StaticParamList<typeof RootStack>;

declare global {
  namespace ReactNavigation {
    // React Navigation's documented way to type every route. It needs an interface so the types merge.
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
