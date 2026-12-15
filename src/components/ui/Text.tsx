import { ComponentProps, useSyncExternalStore } from 'react';
import { StyleSheet, Text as NativeText } from 'react-native';

// The app's Text. It is React Native's Text with the font size scaled by the Appearance "Text size" choice, so every screen
// follows one setting without its own styles changing (sizes are fixed inside each file's StyleSheet). Use this, not
// react-native's Text, in screens and components.
let scale = 1;
const listeners = new Set<() => void>();

export function setTextScale(newScale: number) {
  scale = newScale;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export default function Text({ style, ...rest }: ComponentProps<typeof NativeText>) {
  const currentScale = useSyncExternalStore(subscribe, () => scale);
  if (currentScale === 1) return <NativeText style={style} {...rest} />;
  const flat = StyleSheet.flatten(style) ?? {};
  const scaled = {
    ...flat,
    fontSize: (flat.fontSize ?? 14) * currentScale,
    ...(flat.lineHeight ? { lineHeight: flat.lineHeight * currentScale } : {}),
  };
  return <NativeText style={scaled} {...rest} />;
}
