import { ComponentProps, useSyncExternalStore } from 'react';
import { useFeedbackTarget } from '../../feedback/feedbackTargets';
import { StyleSheet, Text as NativeText } from 'react-native';

// The app's Text. It is React Native's Text with the Appearance choices for text applied (size, bold, line spacing, and
// whether the phone's own font size also counts), so every screen follows one setting without its own styles changing
// (sizes are fixed inside each file's StyleSheet). Use this, not react-native's Text, in screens and components.
type TextOptions = { scale: number; isBold: boolean; lineSpacing: number; followPhoneFont: boolean };
let options: TextOptions = { scale: 1, isBold: false, lineSpacing: 1, followPhoneFont: true };
const listeners = new Set<() => void>();

export function setTextOptions(changes: Partial<TextOptions>) {
  options = { ...options, ...changes };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export default function Text({ style, ...rest }: ComponentProps<typeof NativeText>) {
  // Feedback mode can point at a single piece of text. The name never holds the words shown, which may be a course or a grade.
  const flatSize = StyleSheet.flatten(style)?.fontSize ?? 14;
  const feedbackRef = useFeedbackTarget(flatSize >= 18 ? 'A heading' : 'A line of text');
  const current = useSyncExternalStore(subscribe, () => options);
  const isPlain = current.scale === 1 && !current.isBold && current.lineSpacing === 1 && current.followPhoneFont;
  if (isPlain) return <NativeText ref={feedbackRef} style={style} {...rest} />;
  const flat = StyleSheet.flatten(style) ?? {};
  const fontSize = (flat.fontSize ?? 14) * current.scale;
  const scaled = {
    ...flat,
    fontSize,
    // Line spacing multiplies the text's own line height, or a normal one (1.3 times the size) when it has none.
    ...(flat.lineHeight || current.lineSpacing !== 1
      ? { lineHeight: (flat.lineHeight ? flat.lineHeight * current.scale : fontSize * 1.3) * current.lineSpacing }
      : {}),
    ...(current.isBold && (flat.fontWeight === undefined || flat.fontWeight === 'normal' || flat.fontWeight === '400')
      ? { fontWeight: '700' as const }
      : {}),
  };
  return <NativeText ref={feedbackRef} style={scaled} allowFontScaling={current.followPhoneFont} {...rest} />;
}
