export const minRequestGapMs = 1;
export const maxRequestGapMs = 60_000;
export const minConcurrentRequests = 1;
export const maxConcurrentRequests = 50;

export type RequestQueueSettings = {
  minGapMs: number;
  maxConcurrent: number;
};

export const defaultRequestQueueSettings: RequestQueueSettings = { minGapMs: 50, maxConcurrent: 5 };
const listeners = new Set<() => void>();
let settings = defaultRequestQueueSettings;

export function getRequestQueueSettings(): RequestQueueSettings {
  return settings;
}

export function validateRequestQueueSettings(next: RequestQueueSettings): void {
  if (!Number.isSafeInteger(next.minGapMs) || next.minGapMs < minRequestGapMs || next.minGapMs > maxRequestGapMs) {
    throw new RangeError(
      `Brightspace request gap must be a whole number from ${minRequestGapMs} to ${maxRequestGapMs} ms.`,
    );
  }
  if (
    !Number.isSafeInteger(next.maxConcurrent) ||
    next.maxConcurrent < minConcurrentRequests ||
    next.maxConcurrent > maxConcurrentRequests
  ) {
    throw new RangeError(
      `Brightspace request concurrency must be a whole number from ${minConcurrentRequests} to ${maxConcurrentRequests}.`,
    );
  }
}

function publishSettings(next: RequestQueueSettings): void {
  validateRequestQueueSettings(next);
  settings = next;
  listeners.forEach((listener) => listener());
}

export function initializeRequestQueueSettings(next: RequestQueueSettings): void {
  publishSettings(next);
}

export function updateRequestQueueSettings(next: RequestQueueSettings): void {
  publishSettings(next);
}

export function subscribeRequestQueueSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
