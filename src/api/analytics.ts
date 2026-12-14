import PostHog from 'posthog-react-native';

import { hasAnalyticsConsent } from '../hooks/useAnalyticsConsent';
import { featureUsedEvent, FeatureName, ScreenName, screenOpenedEvent } from './analyticsEvents';
import { filterAnalyticsEvent } from './analyticsFilter';

// PostHog, for error reports (always on) and usage counts (only after the person says yes). Decision 0033.
// The key comes from an untracked .env file. With no key, or in the development build, nothing is sent and every
// function here does nothing, so the app runs the same without it. The development build can be allowed to send
// (to try it against a test server) by setting EXPO_PUBLIC_POSTHOG_IN_DEV=true.
const projectKey = process.env.EXPO_PUBLIC_POSTHOG_KEY;
const host = process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';
const isAllowedInDevelopment = process.env.EXPO_PUBLIC_POSTHOG_IN_DEV === 'true';

let client: PostHog | null = null;

export function initAnalytics() {
  if (client || !projectKey || (__DEV__ && !isAllowedInDevelopment)) {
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

// The filter runs when an event is made, not when it is sent. So a usage count is sent straight away, instead of waiting
// in the queue, which keeps "switch it off" true: nothing made while it was on is left waiting to go out afterwards
// (except when the phone is offline).
function captureAndSend(eventName: string, properties: Record<string, string>) {
  client?.capture(eventName, properties);
  client?.flush().catch(() => undefined);
}

// Counts a screen being opened. The names are the fixed list in analyticsEvents.ts.
export function trackScreen(screenName: ScreenName) {
  captureAndSend(screenOpenedEvent, { screen: screenName });
}

// Counts a feature being used. The names are the fixed list in analyticsEvents.ts, so a course, grade or person
// cannot be put in one.
export function trackFeature(featureName: FeatureName) {
  captureAndSend(featureUsedEvent, { feature: featureName });
}

// A new random id, so what one person did on this phone is not linked to the next person who signs in.
export function resetAnalyticsIdentity() {
  client?.reset();
}

// For the debug page: what is on, and the random id. Never anything about the person.
export function getAnalyticsStatus() {
  return {
    hasKey: Boolean(projectKey),
    host,
    isRunning: client !== null,
    isDevelopmentBuild: __DEV__,
    anonymousId: client?.getDistinctId() ?? null,
  };
}

// For the debug page: sends a real error report through the same filter, then waits for it to be sent.
export async function sendTestError() {
  client?.captureException(new Error('NoPulse analytics test error'));
  await client?.flush();
}

// For the debug page: sends a real usage count (it is dropped, as it would be for any count, unless consent is on).
export async function sendTestFeature() {
  trackFeature('analytics test');
  await client?.flush();
}
