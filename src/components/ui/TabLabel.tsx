import { Text } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { readSetting } from '../../db/settings';
import { tabLabelsSettingKey } from '../../hooks/useAppearanceChoices';

// The word under a bottom tab, shown always, only on the selected tab, or never (Appearance, "Labels under the bottom tabs").
// Read from the cache like useTheme does, because the saved choice is loaded once after sign-in.
export default function TabLabel({ label, color, focused }: { label: string; color: string; focused: boolean }) {
  const { data } = useQuery<string>({
    queryKey: ['setting', tabLabelsSettingKey],
    queryFn: async () => (await readSetting(tabLabelsSettingKey)) ?? '',
    enabled: false,
  });
  if (data === 'never' || (data === 'selected' && !focused)) return null;
  return <Text style={{ color, fontSize: 11, fontWeight: focused ? '700' : '400' }}>{label}</Text>;
}
