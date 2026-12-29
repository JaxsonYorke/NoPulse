import { useSyncExternalStore } from 'react';

import Storage from 'expo-sqlite/kv-store';

import {
  defaultRequestQueueSettings,
  getRequestQueueSettings,
  initializeRequestQueueSettings,
  maxConcurrentRequests,
  maxRequestGapMs,
  minConcurrentRequests,
  minRequestGapMs,
  subscribeRequestQueueSettings,
  updateRequestQueueSettings,
  validateRequestQueueSettings,
} from '../api/requestQueueSettings';
import type { RequestQueueSettings } from '../api/requestQueueSettings';

const minGapKey = 'brightspaceRequestMinGapMs';
const maxConcurrentKey = 'brightspaceRequestMaxConcurrent';

function readInteger(key: string, minimum: number, maximum: number, fallback: number): number {
  const saved = Storage.getItemSync(key);
  if (saved === null) return fallback;

  const value = Number(saved);
  if (Number.isSafeInteger(value) && value >= minimum && value <= maximum) return value;

  console.warn(`Invalid saved Brightspace request setting "${key}"; resetting to its default.`);
  Storage.removeItemSync(key);
  return fallback;
}

initializeRequestQueueSettings({
  minGapMs: readInteger(minGapKey, minRequestGapMs, maxRequestGapMs, defaultRequestQueueSettings.minGapMs),
  maxConcurrent: readInteger(
    maxConcurrentKey,
    minConcurrentRequests,
    maxConcurrentRequests,
    defaultRequestQueueSettings.maxConcurrent,
  ),
});

export function setRequestQueueSettings(next: Partial<RequestQueueSettings>): void {
  const current = getRequestQueueSettings();
  const updated = { ...current, ...next };
  validateRequestQueueSettings(updated);
  if (updated.minGapMs !== current.minGapMs) {
    Storage.setItemSync(minGapKey, String(updated.minGapMs));
  }
  if (updated.maxConcurrent !== current.maxConcurrent) {
    Storage.setItemSync(maxConcurrentKey, String(updated.maxConcurrent));
  }
  updateRequestQueueSettings(updated);
}

export function useRequestQueueSettings() {
  return useSyncExternalStore(
    subscribeRequestQueueSettings,
    getRequestQueueSettings,
    getRequestQueueSettings,
  );
}
