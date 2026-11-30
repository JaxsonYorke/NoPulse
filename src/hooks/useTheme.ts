import { DarkTheme, DefaultTheme, Theme } from '@react-navigation/native';
import { useColorScheme } from 'react-native';

import { darkColors, lightColors, ThemeColors } from '../utils/theme';

// Follows the phone's light or dark setting. The Appearance screen's choice is not wired in yet.
export function useTheme(): { colors: ThemeColors; isDark: boolean } {
  const isDark = useColorScheme() === 'dark';
  return { colors: isDark ? darkColors : lightColors, isDark };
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
