import { getRequestQueueSettings, subscribeRequestQueueSettings } from './requestQueueSettings';

// One queue for every Brightspace call, with conservative device-wide limits and in-flight request sharing.
type Job = () => Promise<void>;

const waiting: Job[] = [];
const inFlight = new Map<string, Promise<unknown>>();
let activeCount = 0;
let lastStartedAt = 0;
let pumpTimer: ReturnType<typeof setTimeout> | null = null;

function pump() {
  const { maxConcurrent, minGapMs } = getRequestQueueSettings();
  if (pumpTimer !== null || activeCount >= maxConcurrent || waiting.length === 0) {
    return;
  }
  const delay = Math.max(0, lastStartedAt + minGapMs - Date.now());
  pumpTimer = setTimeout(() => {
    pumpTimer = null;
    const { maxConcurrent: currentMaxConcurrent } = getRequestQueueSettings();
    const job = activeCount < currentMaxConcurrent ? waiting.shift() : undefined;
    if (job) {
      activeCount += 1;
      lastStartedAt = Date.now();
      job().finally(() => {
        activeCount -= 1;
        pump();
      });
    }
    pump();
  }, delay);
}

subscribeRequestQueueSettings(() => {
  if (pumpTimer !== null) {
    clearTimeout(pumpTimer);
    pumpTimer = null;
  }
  pump();
});

export function enqueueRequest<T>(key: string, task: () => Promise<T>): Promise<T> {
  const existing = inFlight.get(key);
  if (existing) {
    return existing as Promise<T>;
  }

  const result = new Promise<T>((resolve, reject) => {
    waiting.push(() => task().then(resolve, reject));
  }).finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, result);
  pump();
  return result;
}
