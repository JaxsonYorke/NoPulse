import { useEffect } from 'react';

import { setTextOptions } from '../components/ui/Text';
import { useSavedSetting } from './useSavedSetting';

// Appearance choices that change the colours of the whole app. Saved in `settings`; useTheme reads them from the query
// cache (see useTheme), so they are loaded once here, after sign-in, and every screen follows without being touched.
export const accentHues = ['0', '25', '45', '90', '150', '185', '215', '260', '300', '335'] as const;
export const accentChoices = ['auto', ...accentHues] as const;
export type AccentChoice = (typeof accentChoices)[number];

export const accentSettingKey = 'accent';
export const pureBlackSettingKey = 'pureBlack';
export const highContrastSettingKey = 'highContrast';

export function useAccentChoice(enabled = true) {
  return useSavedSetting<AccentChoice>(accentSettingKey, 'auto', accentChoices, enabled);
}

export function usePureBlackChoice(enabled = true) {
  return useSavedSetting<'on' | 'off'>(pureBlackSettingKey, 'off', ['on', 'off'], enabled);
}

export function useHighContrastChoice(enabled = true) {
  return useSavedSetting<'on' | 'off'>(highContrastSettingKey, 'off', ['on', 'off'], enabled);
}

export const tabLabelChoices = ['always', 'selected', 'never'] as const;
export type TabLabelChoice = (typeof tabLabelChoices)[number];
export const tabLabelsSettingKey = 'tabLabels';

export function useTabLabelsChoice(enabled = true) {
  return useSavedSetting<TabLabelChoice>(tabLabelsSettingKey, 'always', tabLabelChoices, enabled);
}

export const textSizeChoices = ['small', 'default', 'large', 'xlarge', 'huge'] as const;
export type TextSizeChoice = (typeof textSizeChoices)[number];
export const textSizeScales: Record<TextSizeChoice, number> = {
  small: 0.9,
  default: 1,
  large: 1.15,
  xlarge: 1.3,
  huge: 1.5,
};
export const textSizeSettingKey = 'textSize';

export function useTextSizeChoice(enabled = true) {
  return useSavedSetting<TextSizeChoice>(textSizeSettingKey, 'default', textSizeChoices, enabled);
}

export const boldTextSettingKey = 'boldText';
export function useBoldTextChoice(enabled = true) {
  return useSavedSetting<'on' | 'off'>(boldTextSettingKey, 'off', ['on', 'off'], enabled);
}

export const lineSpacingChoices = ['normal', 'tight', 'relaxed'] as const;
export type LineSpacingChoice = (typeof lineSpacingChoices)[number];
export const lineSpacingMultipliers: Record<LineSpacingChoice, number> = { normal: 1, tight: 0.9, relaxed: 1.2 };
export const lineSpacingSettingKey = 'lineSpacing';
export function useLineSpacingChoice(enabled = true) {
  return useSavedSetting<LineSpacingChoice>(lineSpacingSettingKey, 'normal', lineSpacingChoices, enabled);
}

export const followPhoneFontSettingKey = 'followPhoneFont';
export function useFollowPhoneFontChoice(enabled = true) {
  return useSavedSetting<'on' | 'off'>(followPhoneFontSettingKey, 'on', ['on', 'off'], enabled);
}

// Loads all choices once the person is signed in, so useTheme can use them.
export function useLoadAppearanceChoices(isSignedIn: boolean) {
  useAccentChoice(isSignedIn);
  usePureBlackChoice(isSignedIn);
  useHighContrastChoice(isSignedIn);
  useTabLabelsChoice(isSignedIn);
  const { value: textSize } = useTextSizeChoice(isSignedIn);
  const { value: boldText } = useBoldTextChoice(isSignedIn);
  const { value: lineSpacing } = useLineSpacingChoice(isSignedIn);
  const { value: followPhoneFont } = useFollowPhoneFontChoice(isSignedIn);
  useEffect(() => {
    setTextOptions({
      scale: textSizeScales[textSize],
      isBold: boldText === 'on',
      lineSpacing: lineSpacingMultipliers[lineSpacing],
      followPhoneFont: followPhoneFont === 'on',
    });
  }, [textSize, boldText, lineSpacing, followPhoneFont]);
}
