import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TOKENS } from '../../di/tokens';
import {
  GUARDIANSHIP_POLL,
  guardianshipKeys,
  useGivePin,
  useGuardianship,
  useInvitePreview,
} from '../guardianship.queries';
import { fakeKernel } from './fake-kernel';

const PAGE = { ownerName: 'Ada', waiting: null };

function setup(guardianship: Record<string, unknown>) {
  const app = fakeKernel({ [TOKENS.GuardianshipService]: guardianship });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  function wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <DopaminitaProvider app={app}>{children}</DopaminitaProvider>
      </QueryClientProvider>
    );
  }
  return { wrapper, invalidate, queryClient };
}

describe('useGuardianship', () => {
  it('leaves the hand-off code alone while the browser is known', async () => {
    const handOff = vi.fn();
    const { wrapper } = setup({ get: vi.fn().mockResolvedValue(PAGE), handOff });
    const { result } = renderHook(() => useGuardianship('mum', 'code'), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(PAGE));
    expect(handOff).not.toHaveBeenCalled();
  });

  it('trades the code for a cookie when an installed page is not known yet', async () => {
    const get = vi.fn().mockRejectedValueOnce(new Error('who?')).mockResolvedValue(PAGE);
    const handOff = vi.fn().mockResolvedValue(undefined);
    const { wrapper } = setup({ get, handOff });
    const { result } = renderHook(() => useGuardianship('mum', 'code'), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(PAGE));
    expect(handOff).toHaveBeenCalledWith('mum', 'code');
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('says the browser is unknown when there is no code, or it is spent', async () => {
    const get = vi.fn().mockRejectedValue(new Error('who?'));
    const handOff = vi.fn().mockRejectedValue(new Error('spent'));
    const { wrapper } = setup({ get, handOff });

    const none = renderHook(() => useGuardianship('mum'), { wrapper }).result;
    await waitFor(() => expect(none.current.error?.message).toBe('who?'));
    const spent = renderHook(() => useGuardianship('nil', 'code'), { wrapper }).result;
    await waitFor(() => expect(spent.current.error?.message).toBe('spent'));
  });
});

describe('a page that stays open', () => {
  afterEach(() => vi.useRealTimers());

  /** Open for as long as it takes to ask again, `times` times, and to show the answer. */
  async function wait(times: number) {
    await act(() => vi.advanceTimersByTimeAsync(GUARDIANSHIP_POLL.quiet * times + 10));
  }

  it('hears of the next request soon after a moment without a network', async () => {
    vi.useFakeTimers();
    const asked = { ...PAGE, waiting: { id: 'request' } };
    const get = vi
      .fn()
      .mockResolvedValueOnce(PAGE)
      .mockRejectedValueOnce(new Error('no network'))
      .mockResolvedValue(asked);
    const { wrapper } = setup({ get });
    const { result } = renderHook(
      () => {
        const { data, error } = useGuardianship('mum');
        return { data, error };
      },
      { wrapper },
    );
    await wait(1);
    expect(result.current.error?.message).toBe('no network');
    expect(result.current.data).toEqual(PAGE);

    await act(() => vi.advanceTimersByTimeAsync(GUARDIANSHIP_POLL.waiting + 10));
    expect(result.current.data).toEqual(asked);

    // Somebody waits for the answer now.
    const calls = get.mock.calls.length;
    await wait(1);
    expect(get.mock.calls.length - calls).toBeGreaterThan(4);
  });

  it('stops asking once this browser holds no key any more', async () => {
    vi.useFakeTimers();
    const unknown = Object.assign(new Error('who?'), { code: 'GUARDIAN_006' });
    const get = vi.fn().mockResolvedValueOnce(PAGE).mockRejectedValue(unknown);
    const { wrapper } = setup({ get });
    renderHook(() => useGuardianship('mum'), { wrapper });
    await wait(4);
    expect(get).toHaveBeenCalledTimes(2);
  });
});

describe('useInvitePreview', () => {
  it('asks nothing while the address has no token', () => {
    const previewInvite = vi.fn();
    const { wrapper } = setup({ previewInvite });
    const { result } = renderHook(() => useInvitePreview(null), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(previewInvite).not.toHaveBeenCalled();
  });
});

describe('useGivePin', () => {
  it('answers the PIN and reads the page again', async () => {
    const pin = { pin: '4821', expiresAt: new Date() };
    const approve = vi.fn().mockResolvedValue(pin);
    const { wrapper, invalidate } = setup({ approve });
    const { result } = renderHook(() => useGivePin('mum'), { wrapper });

    await act(async () => expect(await result.current.mutateAsync('request')).toBe(pin));

    expect(approve).toHaveBeenCalledWith('mum', 'request');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: guardianshipKeys.page('mum') });
  });

  it('leaves no PIN behind once nothing shows it', async () => {
    const approve = vi.fn().mockResolvedValue({ pin: '4821', expiresAt: new Date() });
    const { wrapper, queryClient } = setup({ approve });
    const { result, unmount } = renderHook(() => useGivePin('mum'), { wrapper });
    await act(() => result.current.mutateAsync('request'));

    unmount();
    await waitFor(() => expect(queryClient.getMutationCache().getAll()).toEqual([]));
  });

  it('reads the page again when somebody answered first', async () => {
    const approve = vi.fn().mockRejectedValue(new Error('REQUEST_003'));
    const { wrapper, invalidate } = setup({ approve });
    const { result } = renderHook(() => useGivePin('mum'), { wrapper });

    await act(() => result.current.mutateAsync('request').catch(() => {}));

    expect(invalidate).toHaveBeenCalledWith({ queryKey: guardianshipKeys.page('mum') });
  });
});
