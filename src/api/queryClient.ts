import { QueryCache, QueryClient } from '@tanstack/react-query';

import { SignedOutError } from './brightspaceErrors';

// Any call that finds the session has ended signs the app out at once, wherever it came from.
export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof SignedOutError) {
        queryClient.setQueryData(['session'], null);
      }
    },
  }),
});
