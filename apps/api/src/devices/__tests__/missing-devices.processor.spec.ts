import type { CommandBus } from '@nestjs/cqrs';
import type { Queue } from 'bullmq';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MissingDevicesProcessor } from '../infrastructure/missing-devices.processor';

describe('MissingDevicesProcessor when the API starts', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const start = (schedule: () => Promise<unknown>) => {
    const queue = { upsertJobScheduler: schedule } as unknown as Queue;
    return new MissingDevicesProcessor(queue, {} as CommandBus).onApplicationBootstrap();
  };

  it('does not keep the API from answering while Redis is away', async () => {
    const started = vi.fn();
    void start(() => new Promise(() => {})).then(started);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(started).toHaveBeenCalledTimes(1);
  });

  it('stops the start when Redis refuses the schedule: nobody would look for quiet devices', async () => {
    await expect(start(() => Promise.reject(new Error('NOAUTH')))).rejects.toThrow('NOAUTH');
  });
});
