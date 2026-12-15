import { useQuery, useQueryClient } from '@tanstack/react-query';

import { readSetting, writeSetting } from '../db/settings';

const settingKey = 'censorMode';
const queryKey = ['censorMode'];

// Censor mode (decided: remembered). Grades show as "•••" until tapped. Saved on the phone with the person's other settings.
export function useCensorMode() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey,
    queryFn: async () => (await readSetting(settingKey)) === 'on',
    staleTime: Infinity,
  });
  const isCensored = query.data ?? false;

  async function setCensored(value: boolean) {
    queryClient.setQueryData(queryKey, value);
    try {
      await writeSetting(settingKey, value ? 'on' : 'off');
    } finally {
      await queryClient.invalidateQueries({ queryKey });
    }
  }
  return { isCensored, setCensored };
}
