import PostHog from 'posthog-react-native';

import { hasAnalyticsConsent } from '../hooks/useAnalyticsConsent';
import { filterAnalyticsEvent } from './analyticsFilter';

// PostHog, for error reports (always on) and usage counts (only after the person says yes). Decision 0033.
// The key comes from an untracked .env file. With no key, or in the development build, nothing is sent and every
// function here does nothing, so the app runs the same without it.
const projectKey = process.env.EXPO_PUBLIC_POSTHOG_KEY;
const host = process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

let client: PostHog | null = null;

export function initAnalytics() {
  if (client || !projectKey || __DEV__) {
    return;
  }
  client = new PostHog(projectKey, {
    host,
    // Only what filterAnalyticsEvent allows leaves the phone. Everything below turns off the automatic extras too.
    before_send: (event) => filterAnalyticsEvent(event, hasAnalyticsConsent()),
    captureAppLifecycleEvents: false,
    enableSessionReplay: false,
    preloadFeatureFlags: false,
    disableGeoip: true,
    personProfiles: 'never',
    errorTracking: {
      autocapture: { uncaughtExceptions: true, unhandledRejections: true, console: false },
      exceptionSteps: { enabled: false },
    },
  });
}

// Names are screen names such as "Courses", never anything from a course.
export function trackScreen(screenName: string) {
  client?.capture('screen opened', { screen: screenName });
}

// Names are fixed words for a feature, such as "course colour changed". Never add a course, grade or person to one.
export function trackFeature(featureName: string) {
  client?.capture('feature used', { feature: featureName });
}

// A new random id, so what one person did on this phone is not linked to the next person who signs in.
export function resetAnalyticsIdentity() {
  client?.reset();
}
