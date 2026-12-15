import { useQuery, useQueryClient } from '@tanstack/react-query';

import { readSetting, writeSetting } from '../db/settings';

// One small choice saved on the phone in `settings` (a theme, a layout). `allowed` guards against an old or odd saved value.
// Until the database can be read, the fallback is used and the read is tried again.
export function useSavedSetting<T extends string>(key: string, fallback: T, allowed: readonly T[], enabled = true) {
  const queryClient = useQueryClient();
  const queryKey = ['setting', key];
  const query = useQuery({
    queryKey,
    queryFn: async () => (await readSetting(key)) ?? '',
    staleTime: Infinity,
    // The database is only open once Brightspace has said who is signed in, which can be a moment after the screen shows.
    retry: 5,
    retryDelay: 500,
    enabled,
  });
  const saved = query.data as T | undefined;
  const value = saved && allowed.includes(saved) ? saved : fallback;

  async function setValue(next: T) {
    queryClient.setQueryData(queryKey, next);
    try {
      await writeSetting(key, next);
    } finally {
      await queryClient.invalidateQueries({ queryKey });
    }
  }
  return { value, setValue };
}
