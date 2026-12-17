import * as Application from 'expo-application';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { readSetting, writeSetting } from '../db/settings';
import { getAvailableUpdate } from '../updates/getAvailableUpdate';
import { useSavedSetting } from './useSavedSetting';

export const installedVersion = Application.nativeApplicationVersion ?? '0.0.0';
const skippedKey = ['setting', 'updateSkippedVersion'];

// The newer release on GitHub, if there is one (decision 0026). `checksAutomatically` is the person's "Check for updates once a
// day" switch; the Update screen asks anyway, because the person pressed it. The answer is kept for a day.
export function useAvailableUpdate(isAsked: boolean) {
  const queryClient = useQueryClient();
  const automatic = useSavedSetting<'on' | 'off'>('updateAutoCheck', 'on', ['on', 'off']);
  const prereleases = useSavedSetting<'on' | 'off'>('updateIncludePrereleases', 'off', ['on', 'off']);
  const skippedQuery = useQuery({
    queryKey: skippedKey,
    queryFn: async () => (await readSetting('updateSkippedVersion')) ?? '',
    staleTime: Infinity,
    retry: 5,
    retryDelay: 500,
  });
  const skippedVersion = skippedQuery.data ?? '';
  const includePrereleases = prereleases.value === 'on';
  const query = useQuery({
    queryKey: ['availableUpdate', includePrereleases, skippedVersion],
    queryFn: () => getAvailableUpdate(installedVersion, { includePrereleases, skippedVersion }),
    enabled: skippedQuery.isSuccess && (isAsked || automatic.value === 'on'),
    staleTime: 24 * 60 * 60 * 1000,
    retry: false,
  });

  async function skipVersion(version: string) {
    queryClient.setQueryData(skippedKey, version);
    await writeSetting('updateSkippedVersion', version);
  }

  return { query, automatic, prereleases, skipVersion };
}
