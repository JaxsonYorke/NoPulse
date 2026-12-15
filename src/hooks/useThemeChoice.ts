import { useEffect } from 'react';
import { Appearance } from 'react-native';

import { useSavedSetting } from './useSavedSetting';

export const themeChoices = ['System', 'Light', 'Dark'] as const;
export type ThemeChoice = (typeof themeChoices)[number];

// The Appearance screen's theme choice, saved on the phone. `enabled` is false until the person is signed in.
export function useThemeChoice(enabled = true) {
  return useSavedSetting<ThemeChoice>('theme', 'System', themeChoices, enabled);
}

// Makes the whole app, and the status bar, follow the saved choice. React Native's own override is used, so useColorScheme
// (and so every screen's colours) follows it without a change anywhere else. System means no override.
export function useApplyThemeChoice(isSignedIn: boolean) {
  const { value } = useThemeChoice(isSignedIn);
  useEffect(() => {
    if (!isSignedIn) return;
    Appearance.setColorScheme(value === 'System' ? 'unspecified' : value === 'Dark' ? 'dark' : 'light');
  }, [isSignedIn, value]);
}
