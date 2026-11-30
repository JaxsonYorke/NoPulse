import { useSession } from './useSession';

// Used by the navigator to show screens only to a signed-in user.
export function useIsSignedIn(): boolean {
  return useSession().status === 'signedIn';
}
