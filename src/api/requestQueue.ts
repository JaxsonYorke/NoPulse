// One queue for every Brightspace call, so the school's server and the owner's account are treated gently:
// at most two requests at once, at least 250 ms between starts, and identical requests in flight share one call.
const maxAtOnce = 2;
const minGapMs = 250;

type Job = () => Promise<void>;

const waiting: Job[] = [];
const inFlight = new Map<string, Promise<unknown>>();
let activeCount = 0;
let lastStartedAt = 0;
let pumpTimer: ReturnType<typeof setTimeout> | null = null;

function pump() {
  if (pumpTimer !== null || activeCount >= maxAtOnce || waiting.length === 0) {
    return;
  }
  const delay = Math.max(0, lastStartedAt + minGapMs - Date.now());
  pumpTimer = setTimeout(() => {
    pumpTimer = null;
    const job = waiting.shift();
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
