import { enqueueRequest } from './requestQueue';

describe('enqueueRequest', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('shares one call between identical requests', async () => {
    const task = jest.fn().mockResolvedValue('answer');
    const first = enqueueRequest('same', task);
    const second = enqueueRequest('same', task);
    await jest.advanceTimersByTimeAsync(1000);
    expect(await first).toBe('answer');
    expect(await second).toBe('answer');
    expect(task).toHaveBeenCalledTimes(1);
  });

  it('runs at most two at once and starts them at least 250 ms apart', async () => {
    const starts: number[] = [];
    let running = 0;
    let mostRunning = 0;
    const slowTask = async () => {
      starts.push(Date.now());
      running += 1;
      mostRunning = Math.max(mostRunning, running);
      await new Promise((resolve) => setTimeout(resolve, 1000));
      running -= 1;
    };
    const all = [1, 2, 3, 4].map((number) => enqueueRequest(`slow-${number}`, slowTask));
    await jest.advanceTimersByTimeAsync(10000);
    await Promise.all(all);
    expect(mostRunning).toBe(2);
    expect(starts).toHaveLength(4);
    for (let index = 1; index < starts.length; index += 1) {
      expect(starts[index] - starts[index - 1]).toBeGreaterThanOrEqual(250);
    }
  });
});
