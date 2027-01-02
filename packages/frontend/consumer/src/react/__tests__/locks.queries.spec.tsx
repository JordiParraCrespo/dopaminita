import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { TOKENS } from '../../di/tokens';
import { guardianDto, lockDto, NOW, requestDto } from '../../modules/locks/__tests__/lock.fixtures';
import { ActivityEntity } from '../../modules/locks/activity.entity';
import { toLock } from '../../modules/locks/lock.mapper';
import {
  LOCK_POLL,
  lockPollInterval,
  locksKeys,
  useLock,
  useLockActivity,
  useOpenRequest,
  useRemoveBlock,
} from '../locks.queries';
import { fakeKernel } from './fake-kernel';

const line = (id: string) => new ActivityEntity(id, 'lock.on', {}, NOW);

function setup(locks: Record<string, unknown>) {
  const app = fakeKernel({ [TOKENS.LocksService]: locks });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  function wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <DopaminitaProvider app={app}>{children}</DopaminitaProvider>
      </QueryClientProvider>
    );
  }
  return { wrapper, invalidate };
}

describe('how often the lock is read', () => {
  const lockOf = (request: ReturnType<typeof requestDto> | null) =>
    toLock(lockDto({ request }), NOW.getTime());

  it('is often while an answer may come, and seldom otherwise', () => {
    expect(lockPollInterval(lockOf(requestDto()))).toBe(LOCK_POLL.waiting);
    expect(lockPollInterval(lockOf(requestDto({ status: 'opened' })))).toBe(LOCK_POLL.quiet);
    expect(lockPollInterval(lockOf(null))).toBe(LOCK_POLL.quiet);
    expect(lockPollInterval(undefined)).toBe(LOCK_POLL.quiet);
    expect(lockPollInterval(lockOf(null), new Error('no network'))).toBe(LOCK_POLL.waiting);
  });

  it('is often while the setup waits for somebody to accept, and not once it is done', () => {
    const invited = guardianDto({ joinedAt: null, inviteExpiresAt: NOW.toISOString() });
    const paceOf = (isOn: boolean, ...guardians: ReturnType<typeof guardianDto>[]) => {
      const { lock } = lockDto();
      const dto = lockDto({ lock: { ...lock, isOn }, guardians });
      return lockPollInterval(toLock(dto, NOW.getTime()));
    };
    expect(paceOf(false, guardianDto(), invited)).toBe(LOCK_POLL.waiting);
    expect(paceOf(false, guardianDto())).toBe(LOCK_POLL.quiet);
    expect(paceOf(false)).toBe(LOCK_POLL.quiet);
    expect(paceOf(true, guardianDto(), invited)).toBe(LOCK_POLL.quiet);
  });
});

describe('useLock', () => {
  it('keeps the same lock when a second read says nothing new', async () => {
    const get = vi.fn(async () => toLock(lockDto(), NOW.getTime()));
    const { wrapper } = setup({ get });
    const { result } = renderHook(() => useLock(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const first = result.current.data;

    await act(() => result.current.refetch());

    expect(get).toHaveBeenCalledTimes(2);
    expect(result.current.data).toBe(first);
  });
});

describe('useLockActivity', () => {
  it('tells the story oldest first, with the earlier page on top', async () => {
    const listActivity = vi.fn(async (before: string | null) =>
      before === null
        ? { items: [line('4'), line('3')], before: '3' }
        : { items: [line('2'), line('1')], before: null },
    );
    const { wrapper } = setup({ listActivity });
    const { result } = renderHook(() => useLockActivity(), { wrapper });
    await waitFor(() => expect(result.current.data?.map(({ id }) => id)).toEqual(['3', '4']));

    act(() => void result.current.fetchNextPage());

    await waitFor(() =>
      expect(result.current.data?.map(({ id }) => id)).toEqual(['1', '2', '3', '4']),
    );
    expect(result.current.hasNextPage).toBe(false);
  });

  it('asks for no more in a minute with every page open than with one', async () => {
    vi.useFakeTimers();
    try {
      const listActivity = vi.fn(async (before: string | null) => {
        const id = before === null ? 9 : Number(before) - 1;
        return { items: [line(String(id))], before: id > 0 ? String(id) : null };
      });
      const { wrapper } = setup({ listActivity });
      const { result } = renderHook(
        () => {
          const { data, fetchNextPage } = useLockActivity();
          return { data, fetchNextPage };
        },
        { wrapper },
      );
      const perInterval = async (intervals: number) => {
        const calls = listActivity.mock.calls.length;
        await act(() => vi.advanceTimersByTimeAsync(LOCK_POLL.quiet * intervals));
        return (listActivity.mock.calls.length - calls) / intervals;
      };
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(await perInterval(4)).toBe(1);

      for (let page = 1; page < 5; page++) {
        await act(() => result.current.fetchNextPage());
      }
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(result.current.data).toHaveLength(5);
      expect(await perInterval(10)).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('is an empty story when nothing happened yet', async () => {
    const { wrapper } = setup({ listActivity: async () => ({ items: [], before: null }) });
    const { result } = renderHook(() => useLockActivity(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([]));
  });
});

describe('a change of the lock', () => {
  it('reads the lock and its story again before the caller hears of it', async () => {
    const removeBlock = vi.fn().mockResolvedValue(undefined);
    const { wrapper, invalidate } = setup({ removeBlock });
    const onSuccess = vi.fn(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: locksKeys.all }),
    );
    const { result } = renderHook(() => useRemoveBlock({ onSuccess }), { wrapper });

    await act(() => result.current.mutateAsync('x'));

    expect(removeBlock).toHaveBeenCalledWith('x');
    expect(onSuccess).toHaveBeenCalledOnce();
  });

  it('reads it again after a refusal too, and still tells the caller', async () => {
    const openWithPin = vi.fn().mockRejectedValue(new Error('no'));
    const onError = vi.fn();
    const { wrapper, invalidate } = setup({ openWithPin });
    const { result } = renderHook(() => useOpenRequest({ onError }), { wrapper });

    await act(() => result.current.mutateAsync({ requestId: 'r', pin: '1234' }).catch(() => {}));

    expect(invalidate).toHaveBeenCalledWith({ queryKey: locksKeys.all });
    expect(onError).toHaveBeenCalledOnce();
  });

  it('opens with the PIN it is given, and alone without one', async () => {
    const openWithPin = vi.fn().mockResolvedValue(undefined);
    const openAlone = vi.fn().mockResolvedValue(undefined);
    const { wrapper } = setup({ openWithPin, openAlone });
    const { result } = renderHook(() => useOpenRequest(), { wrapper });

    await act(() => result.current.mutateAsync({ requestId: 'r', pin: '0042' }));
    await act(() => result.current.mutateAsync({ requestId: 'r' }));

    expect(openWithPin.mock.calls).toEqual([['r', '0042']]);
    expect(openAlone.mock.calls).toEqual([['r']]);
  });
});
