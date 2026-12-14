import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

// Whether the person allows usage counts (decision 0033). Error reports do not depend on this: they are always on.
// 'on' or 'off' once they have answered, nothing before that. It belongs to the phone, not to a person, so it is kept
// in the key-value store outside the per-person databases (decision 0031), like debug mode.
const consentKey = 'analyticsConsent';
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function hasAnalyticsConsent(): boolean {
  return Storage.getItemSync(consentKey) === 'on';
}

export function setAnalyticsConsent(isAllowed: boolean) {
  Storage.setItemSync(consentKey, isAllowed ? 'on' : 'off');
  listeners.forEach((listener) => listener());
}

export function useAnalyticsConsent(): boolean {
  return useSyncExternalStore(subscribe, hasAnalyticsConsent);
}
