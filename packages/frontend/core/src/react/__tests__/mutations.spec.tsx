import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { DopaminitaApp } from '../../di/dopaminita-app';
import { useLogin, useLogout } from '../auth.queries';
import { DopaminitaProvider } from '../context';
import { withCacheOnSuccess } from '../mutations';

/**
 * Every mutation hook takes `options`, and a caller's `onSuccess` must run
 * alongside the hook's cache update, never instead of it. Each case passes one.
 */

const LOCK = ['lock', 'home'] as const;

function setup() {
  const auth = {
    login: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue(undefined),
  };
  const app = { auth } as unknown as DopaminitaApp;
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <DopaminitaProvider app={app}>{children}</DopaminitaProvider>
    </QueryClientProvider>
  );
  return { wrapper, queryClient };
}

describe('withCacheOnSuccess', () => {
  it('runs the hook’s update, waits for it, then the caller’s onSuccess', async () => {
    const order: string[] = [];
    const options = withCacheOnSuccess<string, Error, void>(
      { onSuccess: () => void order.push('caller') },
      async () => {
        await Promise.resolve();
        order.push('update');
      },
    );

    await options.onSuccess?.('data', undefined, undefined, {} as never);

    expect(order).toEqual(['update', 'caller']);
  });
});

describe('a caller’s onSuccess runs alongside the cache update', () => {
  it('logout still clears the cache when the screen navigates on success', async () => {
    const { wrapper, queryClient } = setup();
    queryClient.setQueryData(LOCK, { blocks: [] });
    const navigate = vi.fn();

    const { result } = renderHook(() => useLogout({ onSuccess: navigate }), { wrapper });
    act(() => result.current.mutate());

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(navigate).toHaveBeenCalled();
    expect(queryClient.getQueryData(LOCK)).toBeUndefined();
  });

  it('login leaves the navigation to the screen', async () => {
    const { wrapper } = setup();
    const onSuccess = vi.fn();

    const { result } = renderHook(() => useLogin({ onSuccess }), { wrapper });
    act(() => result.current.mutate({ email: 'a@b.test', password: 'secret' }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(onSuccess).toHaveBeenCalledOnce();
  });
});
