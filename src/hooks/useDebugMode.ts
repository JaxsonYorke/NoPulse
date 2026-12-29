import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { setRequestDebugLoggingEnabled } from '../utils/requestDebugState';

// Debug mode shows testing pages (for now the Session log). It is turned on by tapping the version on About seven
// times, like Android's developer options. It belongs to the phone, not to a person, so it is kept in the key-value
// store outside the per-person databases (decision 0031).
const listeners = new Set<() => void>();
const debugModeKey = 'debugMode';

setRequestDebugLoggingEnabled(Storage.getItemSync(debugModeKey) === 'on');

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function readDebugMode(): boolean {
  return Storage.getItemSync(debugModeKey) === 'on';
}

export function setDebugMode(isOn: boolean) {
  if (isOn) {
    Storage.setItemSync(debugModeKey, 'on');
  } else {
    Storage.removeItemSync(debugModeKey);
  }
  setRequestDebugLoggingEnabled(isOn);
  listeners.forEach((listener) => listener());
}

export function useDebugMode(): boolean {
  return useSyncExternalStore(subscribe, readDebugMode);
}
