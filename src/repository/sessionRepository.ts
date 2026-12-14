import CookieManager from '@preeternal/react-native-cookie-manager';

import { resetAnalyticsIdentity, trackFeature } from '../api/analytics';
import { queryClient } from '../api/queryClient';
import { clearCache } from '../db/apiCache';
import { setCurrentUser } from '../db/database';
import { clearAnalyticsConsent } from '../hooks/useAnalyticsConsent';

// Signs out for real (decision 0010). Brightspace's session is only the cookies shared between the sign-in WebView and
// the app's own requests, so clearing them ends it on this phone. The saved Brightspace answers go too, so the next person
// to sign in finds nothing of the last one's. Each person has their own database file, so their own choices stay in it. The owner's own choices (colours, notes, settings) stay.
export async function signOut(): Promise<void> {
  trackFeature('signed out');
  await CookieManager.clearAll();
  await clearCache();
  // Closes this person's database file (it stays on the phone for their next sign-in) and loads no one's.
  await setCurrentUser(null);
  clearAnalyticsConsent();
  resetAnalyticsIdentity();
  // Everything fetched is dropped, then the session is set to signed out, which swaps the app to the sign-in screen.
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' });
  queryClient.setQueryData(['session'], null);
}
