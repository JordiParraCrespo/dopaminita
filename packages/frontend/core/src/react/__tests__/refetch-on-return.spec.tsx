import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { A_MOMENT, useRefetchOnReturn } from '../refetch-on-return';

const pageKeys = { current: () => ['page', 'current'] as const };

const never = () => new Promise<string>(() => {});

function open(ask: () => Promise<string>, { staleTime = 0 } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(
    () => {
      useRefetchOnReturn(queryClient);
      return useQuery({
        queryKey: pageKeys.current(),
        queryFn: ask,
        staleTime,
        refetchInterval: 30_000,
      }).data;
    },
    { wrapper },
  );
}

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

async function turn(state: 'hidden' | 'visible') {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  });
}

describe('coming back to a page', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('asks again a moment later, and once', async () => {
    const ask = vi.fn().mockResolvedValueOnce('quiet').mockResolvedValue('asked');
    const { result } = open(ask);
    await pass(0);
    await turn('hidden');
    await turn('visible');
    await pass(A_MOMENT - 10);
    expect(ask).toHaveBeenCalledTimes(1);

    await pass(20);
    expect(result.current).toBe('asked');
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('does not wait for what hangs since before', async () => {
    const ask = vi
      .fn()
      .mockResolvedValueOnce('quiet')
      .mockImplementationOnce(never)
      .mockResolvedValue('asked');
    const { result } = open(ask);
    await pass(0);
    await pass(30_000);
    expect(ask).toHaveBeenCalledTimes(2);
    await turn('hidden');
    await turn('visible');
    await pass(A_MOMENT + 10);
    expect(result.current).toBe('asked');
  });

  it('asks nothing when the page is gone again within the moment', async () => {
    const ask = vi.fn().mockResolvedValue('quiet');
    open(ask);
    await pass(0);
    await turn('hidden');
    await turn('visible');
    await turn('hidden');
    await pass(A_MOMENT * 2);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('leaves alone what is still fresh', async () => {
    const ask = vi.fn().mockResolvedValue('quiet');
    open(ask, { staleTime: 60_000 });
    await pass(0);
    await turn('hidden');
    await turn('visible');
    await pass(A_MOMENT + 10);
    expect(ask).toHaveBeenCalledTimes(1);
  });
});
