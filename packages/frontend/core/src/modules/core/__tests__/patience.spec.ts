import {
  applyApiClientConfig,
  HealthApi,
  heyApiSdk,
  OpenAPI,
  PATIENCE,
} from '@dopaminita/api-client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A server that takes the request and never answers it, until it is hung up on. */
const silence = (_: unknown, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
  });

describe('a request that gets no answer', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    // The real one keeps its own time, which no test can move.
    vi.spyOn(AbortSignal, 'timeout').mockImplementation((ms) => {
      const limit = new AbortController();
      setTimeout(() => limit.abort(new DOMException('', 'TimeoutError')), ms);
      return limit.signal;
    });
    vi.stubGlobal('fetch', vi.fn(silence));
    OpenAPI.BASE = 'https://api.example';
    await applyApiClientConfig({ baseUrl: 'https://api.example' });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    ['the lock', () => heyApiSdk.getLock({ throwOnError: true })],
    ['what the server can do', () => HealthApi.deploymentCapabilities()],
  ])('ends by itself when it asks for %s', async (_, ask) => {
    const ended = vi.fn();
    void Promise.resolve(ask()).catch(ended);
    await vi.advanceTimersByTimeAsync(PATIENCE - 1);
    expect(ended).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(ended).toHaveBeenCalledWith(expect.objectContaining({ name: 'TimeoutError' }));
  });

  it('ends on an old iPhone, whose Safari has no `AbortSignal.timeout`', async () => {
    Reflect.set(AbortSignal, 'timeout', undefined);
    const ended = vi.fn();
    void heyApiSdk.getLock({ throwOnError: true }).catch(ended);
    await vi.advanceTimersByTimeAsync(PATIENCE - 1);
    expect(ended).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(ended).toHaveBeenCalledWith(expect.objectContaining({ name: 'TimeoutError' }));
  });

  it('still ends when whoever asked no longer wants it', async () => {
    const ended = vi.fn();
    const caller = new AbortController();
    void heyApiSdk.getLock({ throwOnError: true, signal: caller.signal }).catch(ended);
    await vi.advanceTimersByTimeAsync(1);
    caller.abort();
    await vi.advanceTimersByTimeAsync(1);
    expect(ended).toHaveBeenCalledWith(expect.objectContaining({ name: 'AbortError' }));
  });
});
