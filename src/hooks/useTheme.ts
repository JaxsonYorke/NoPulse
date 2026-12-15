import { DarkTheme, DefaultTheme, Theme } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useColorScheme } from 'react-native';

import { readSetting } from '../db/settings';
import { darkColors, lightColors, ThemeColors } from '../utils/theme';
import { accentHues, accentSettingKey, highContrastSettingKey, pureBlackSettingKey } from './useAppearanceChoices';

// A saved Appearance choice, read from the cache only: useLoadAppearanceChoices fetches it once the person is signed in, and
// this observer is disabled so it never reads the database itself (it may not be open yet, for example on the sign-in screen).
// It has the same query function as useSavedSetting, because both share one cache entry.
function useCachedChoice(key: string): string | undefined {
  return useQuery<string>({
    queryKey: ['setting', key],
    queryFn: async () => (await readSetting(key)) ?? '',
    enabled: false,
  }).data;
}

// Follows the phone's light or dark setting (the Appearance theme choice is applied to the phone's setting, see
// useApplyThemeChoice), then the accent colour and pure black choices on top.
export function useTheme(): { colors: ThemeColors; isDark: boolean } {
  const isDark = useColorScheme() === 'dark';
  const accent = useCachedChoice(accentSettingKey);
  const isPureBlack = useCachedChoice(pureBlackSettingKey) === 'on';
  const isHighContrast = useCachedChoice(highContrastSettingKey) === 'on';
  const base = isDark ? darkColors : lightColors;
  const colors: ThemeColors = { ...base };
  if (isDark && isPureBlack) {
    colors.background = '#000000';
    colors.surface = '#121212';
    colors.surfaceRaised = '#1e1e1e';
    colors.line = '#2a2a2a';
  }
  if (isHighContrast) {
    // Stronger text and borders, for people who find the default greys too faint.
    colors.text = isDark ? '#ffffff' : '#000000';
    colors.muted = isDark ? '#d6d3cb' : '#3d3b36';
    colors.line = isDark ? '#8a8a8a' : '#8a867c';
  }
  if (accent && (accentHues as readonly string[]).includes(accent)) {
    colors.accent = `hsl(${accent} 62% 42%)`;
    colors.accentText = '#ffffff';
    colors.accentInk = isDark ? `hsl(${accent} 62% 68%)` : `hsl(${accent} 62% 38%)`;
  }
  return { colors, isDark };
}

// Colours for React Navigation itself (tab bar, screen background), so they match the design.
export function useNavigationTheme(): Theme {
  const { colors, isDark } = useTheme();
  const base = isDark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.accentInk,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.line,
    },
  };
}
