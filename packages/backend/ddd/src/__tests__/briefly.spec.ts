import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { briefly } from '../briefly';

describe('briefly', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const later = <T>(ms: number, end: () => T) =>
    new Promise<T>((resolve, reject) => {
      setTimeout(() => {
        try {
          resolve(end());
        } catch (error) {
          reject(error);
        }
      }, ms);
    });
  const fail = () => {
    throw new Error('Refused');
  };

  it('ends with the work, and leaves no timer behind', async () => {
    await expect(briefly(Promise.resolve('done'))).resolves.toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('goes on without work that takes longer, and the work still ends', async () => {
    const ended = vi.fn();
    const waiting = briefly(later(10_000, ended), 1_000);
    const went = vi.fn();
    void waiting.then(went);

    await vi.advanceTimersByTimeAsync(999);
    expect(went).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(went).toHaveBeenCalledTimes(1);
    expect(ended).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(9_000);
    expect(ended).toHaveBeenCalledTimes(1);
  });

  it('fails as the work does while somebody waits', async () => {
    const waiting = expect(briefly(later(500, fail), 1_000)).rejects.toThrow('Refused');
    await vi.advanceTimersByTimeAsync(500);
    await waiting;
    expect(vi.getTimerCount()).toBe(0);
  });

  it('takes a failure nobody waits for any more as no reason to end the process', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const waiting = briefly(later(2_000, fail), 1_000);
      await vi.advanceTimersByTimeAsync(1_000);
      await waiting;
      await vi.advanceTimersByTimeAsync(1_000);
      vi.useRealTimers();
      // Node says so a full turn later.
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });
});
