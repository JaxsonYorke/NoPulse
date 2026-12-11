import CookieManager from '@preeternal/react-native-cookie-manager';

import { queryClient } from '../api/queryClient';
import { clearCache } from '../db/apiCache';

// Signs out for real (decision 0010). Brightspace's session is only the cookies shared between the sign-in WebView and
// the app's own requests, so clearing them ends it on this phone. The saved Brightspace answers go too, so the next person
// to sign in finds nothing of the last one's. The owner's own choices (colours, notes, settings) stay.
export async function signOut(): Promise<void> {
  await CookieManager.clearAll();
  await clearCache();
  // Everything fetched is dropped, then the session is set to signed out, which swaps the app to the sign-in screen.
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' });
  queryClient.setQueryData(['session'], null);
}
