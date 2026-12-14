import { useHasNotAnsweredAnalytics } from './useAnalyticsConsent';
import { useIsSignedIn } from './useIsSignedIn';

// True for a signed-in person who has not been through the first-run page yet. For now the page only asks about usage
// counts (decision 0033), so "not answered" is the test. More questions can join it as the onboarding grows.
export function useNeedsOnboarding(): boolean {
  const isSignedIn = useIsSignedIn();
  const hasNotAnswered = useHasNotAnsweredAnalytics();
  return isSignedIn && hasNotAnswered;
}
