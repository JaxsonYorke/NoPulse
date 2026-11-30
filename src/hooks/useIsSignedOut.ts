import { useSession } from './useSession';

// Used by the navigator to show the login screen only when nobody is signed in.
export function useIsSignedOut(): boolean {
  return useSession().status === 'signedOut';
}
