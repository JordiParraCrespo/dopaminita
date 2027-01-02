import { QueryClient, QueryClientProvider, useInfiniteQuery } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { useEntityQuery } from '../entity-query';
import { useSteadyError } from '../steady-error';

const thingsKeys = {
  all: ['things'] as const,
  one: (id: number) => [...thingsKeys.all, 'one', id] as const,
};

/** A server whose every answer is given by hand, once it was asked. */
function server() {
  const asked: { resolve: (what: string) => void; reject: (why: Error) => void }[] = [];
  const next = async () => {
    await waitFor(() => expect(asked).not.toEqual([]));
    return asked.splice(0, 1)[0];
  };
  return {
    ask: () => new Promise<string>((resolve, reject) => asked.push({ resolve, reject })),
    fails: async (why: string) => (await next()).reject(new Error(why)),
    answers: async (what: string) => (await next()).resolve(what),
  };
}

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

/** Reads, and keeps what was said at every moment in between. */
function reading<TProps, TRead extends { isError: boolean }>(
  read: (props: TProps) => TRead,
  initialProps?: TProps,
) {
  const said: boolean[] = [];
  const { result, rerender } = renderHook(
    (props: TProps) => {
      const query = read(props);
      said.push(query.isError);
      return query;
    },
    { wrapper, initialProps },
  );
  const shows = (what: object) => waitFor(() => expect(result.current).toMatchObject(what));
  return { result, rerender, said, shows };
}

describe('useSteadyError', () => {
  it('keeps saying that the first try failed while it asks again', async () => {
    const { ask, fails, answers } = server();
    const { result, said, shows } = reading(() =>
      useEntityQuery({ queryKey: thingsKeys.one(1), queryFn: ask }),
    );
    expect(result.current).toMatchObject({ isPending: true, isError: false, error: null });

    await fails('away');
    await shows({ isFetching: false, isError: true, error: { message: 'away' } });
    void result.current.refetch();
    await shows({ isFetching: true, isPending: false, isError: true, error: { message: 'away' } });

    await fails('still away');
    await shows({ isFetching: false, isError: true, error: { message: 'still away' } });

    void result.current.refetch();
    await answers('here');
    await shows({ isSuccess: true, isError: false, error: null, data: 'here' });
    expect(said.join()).toMatch(/^(false,)+(true,)+false(,false)*$/);
  });

  it('leaves alone what is there when a later try fails', async () => {
    const { ask, fails, answers } = server();
    const { result, shows } = reading(() =>
      useEntityQuery({ queryKey: thingsKeys.one(1), queryFn: ask }),
    );
    await answers('here');
    await shows({ data: 'here' });
    void result.current.refetch();
    await fails('away');
    await shows({ data: 'here', isError: true });

    void result.current.refetch();
    await answers('here again');
    await shows({ data: 'here again', isError: false, error: null });
  });

  it('says nothing about another one that was never tried', async () => {
    const { ask, fails } = server();
    const { result, rerender, shows } = reading(
      ({ id }) => useEntityQuery({ queryKey: thingsKeys.one(id), queryFn: ask }),
      { id: 1 },
    );
    await fails('away');
    await shows({ isError: true });

    rerender({ id: 2 });
    expect(result.current).toMatchObject({ isPending: true, isError: false, error: null });
    await fails('away too');
    await shows({ error: { message: 'away too' } });
  });

  it('does the same for a list that comes in pages', async () => {
    const { ask, fails } = server();
    const { result, shows } = reading(() =>
      useSteadyError(
        useInfiniteQuery({
          queryKey: thingsKeys.one(1),
          queryFn: ask,
          initialPageParam: null,
          getNextPageParam: () => null,
        }),
        thingsKeys.one(1),
      ),
    );
    await fails('away');
    await shows({ isFetching: false, isError: true });
    void result.current.refetch();
    await shows({ isFetching: true, isError: true });
  });
});
