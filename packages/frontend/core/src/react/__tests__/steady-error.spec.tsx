import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { useEntityQuery } from '../entity-query';
import { useSteadyError } from '../steady-error';

const thingsKeys = {
  all: ['things'] as const,
  one: (id: number) => [...thingsKeys.all, 'one', id] as const,
};

/** Does it, and waits until whoever reads has heard of it. */
const then = (what: () => unknown) =>
  act(async () => {
    what();
    await new Promise((done) => setTimeout(done, 5));
  });

/** A server whose every answer is given by hand. */
function server() {
  let last: { resolve: (what: string) => void; reject: (why: Error) => void };
  return {
    ask: () =>
      new Promise<string>((resolve, reject) => {
        last = { resolve, reject };
      }),
    fails: (why: string) => then(() => last.reject(new Error(why))),
    answers: (what: string) => then(() => last.resolve(what)),
  };
}

const again = (query: { refetch: () => unknown }) => then(() => query.refetch());

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useSteadyError', () => {
  it('keeps saying that the first try failed while it asks again', async () => {
    const { ask, fails, answers } = server();
    const { result } = renderHook(
      () => useEntityQuery({ queryKey: thingsKeys.one(1), queryFn: ask }),
      {
        wrapper,
      },
    );
    expect(result.current).toMatchObject({ isPending: true, isError: false, error: null });

    await fails('away');
    await again(result.current);
    expect(result.current).toMatchObject({
      isFetching: true,
      isPending: false,
      isError: true,
      error: { message: 'away' },
    });

    await fails('still away');
    expect(result.current).toMatchObject({ isFetching: false, error: { message: 'still away' } });

    await again(result.current);
    await answers('here');
    expect(result.current).toMatchObject({ isSuccess: true, isError: false, error: null });
    expect(result.current.data).toBe('here');
  });

  it('leaves alone what is there when a later try fails', async () => {
    const { ask, fails, answers } = server();
    const { result } = renderHook(
      () => useEntityQuery({ queryKey: thingsKeys.one(1), queryFn: ask }),
      {
        wrapper,
      },
    );
    await answers('here');
    await again(result.current);
    await fails('away');
    expect(result.current).toMatchObject({ data: 'here', isError: true });

    await again(result.current);
    await answers('here again');
    expect(result.current).toMatchObject({ data: 'here again', isError: false, error: null });
  });

  it('says nothing about another one that was never tried', async () => {
    const { ask, fails } = server();
    const { result, rerender } = renderHook(
      ({ id }) => useEntityQuery({ queryKey: thingsKeys.one(id), queryFn: ask }),
      { wrapper, initialProps: { id: 1 } },
    );
    await fails('away');
    expect(result.current.isError).toBe(true);

    rerender({ id: 2 });
    expect(result.current).toMatchObject({ isPending: true, isError: false, error: null });
    await fails('away too');
    expect(result.current.error).toMatchObject({ message: 'away too' });
  });

  it('does the same for a list that comes in pages', async () => {
    const { ask, fails } = server();
    const { result } = renderHook(
      () =>
        useSteadyError(
          useInfiniteQuery({
            queryKey: thingsKeys.one(1),
            queryFn: ask,
            initialPageParam: null,
            getNextPageParam: () => null,
          }),
          thingsKeys.one(1),
        ),
      { wrapper },
    );
    await fails('away');
    await again(result.current);
    expect(result.current).toMatchObject({ isFetching: true, isError: true });
  });
});
