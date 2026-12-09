import { useSyncExternalStore } from 'react';

// Whether the last call to Brightspace failed for lack of a connection. The API layer sets it, the offline pill reads it.
let offline = false;
const listeners = new Set<() => void>();

export function setOffline(value: boolean) {
  if (offline === value) {
    return;
  }
  offline = value;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useIsOffline(): boolean {
  return useSyncExternalStore(subscribe, () => offline);
}
