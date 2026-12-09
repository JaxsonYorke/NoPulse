import { useQuery } from '@tanstack/react-query';

import { getWhoAmI, WhoAmIUser } from '../repository/userRepository';

export type SessionStatus = 'checking' | 'signedIn' | 'signedOut' | 'error';

type Session = {
  status: SessionStatus;
  user: WhoAmIUser | null;
  recheck: () => void;
};

// Signed in means Brightspace answers "who am I" with a valid user.
export function useSession(): Session {
  const query = useQuery({
    queryKey: ['session'],
    queryFn: getWhoAmI,
    // A failed check is shown to the owner, who can retry, so do not retry silently.
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const recheck = () => {
    query.refetch();
  };

  // Data is looked at first so that a failed re-check does not sign out someone who was already checked.
  if (query.data !== undefined) {
    return {
      status: query.data === null ? 'signedOut' : 'signedIn',
      user: query.data,
      recheck,
    };
  }
  if (query.isError) {
    return { status: 'error', user: null, recheck };
  }
  return { status: 'checking', user: null, recheck };
}
