import { QueryClient, QueryClientProvider, useMutation, useQuery } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createStore } from 'zustand';
import type { DopaminitaApp } from '../../di/dopaminita-app';
import { AppError } from '../../modules/core/errors';
import { authKeys, useSessionRestore } from '../auth.queries';
import { DopaminitaProvider } from '../context';
import { useSessionEnd } from '../session-end';

/**
 * A page that is open when its session ends somewhere else. What breaks if
 * these fail: it stays there, every button on it fails, and only a reload
 * brings back the way in.
 */
beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => void vi.useRealTimers());

const refused = (code: string, status = 401) => new AppError({ code, message: code }, { status });

const thingsKeys = { one: () => ['things', 'one'] as const };

async function open({ isAuthenticated = true, session = null as string | null } = {}) {
  const store = createStore(() => ({ isAuthenticated }));
  const restoreSession = vi.fn(async () => {
    store.setState({ isAuthenticated: session !== null });
    return session;
  });
  const app = { auth: { store, restoreSession } } as unknown as DopaminitaApp;
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <DopaminitaProvider app={app}>{children}</DopaminitaProvider>
    </QueryClientProvider>
  );
  queryClient.setQueryData(authKeys.session(), 'ada');

  let read: () => Promise<string> = async () => 'the lock';
  const { result } = renderHook(
    () => {
      useSessionEnd();
      return {
        gate: useSessionRestore(),
        lock: useQuery({ queryKey: thingsKeys.one(), queryFn: () => read() }),
        ask: useMutation({ mutationFn: () => read() }),
      };
    },
    { wrapper },
  );
  await waitFor(() => expect(result.current.lock.data).toBe('the lock'));
  const fail = (error: Error) => {
    read = () => Promise.reject(error);
  };
  return { result, store, restoreSession, fail };
}

it('asks for the session again when a read says that it is over', async () => {
  const { result, store, restoreSession, fail } = await open();
  expect(restoreSession).not.toHaveBeenCalled();

  fail(refused('AUTH_001'));
  await act(() => result.current.lock.refetch());
  await waitFor(() => expect(store.getState().isAuthenticated).toBe(false));
  expect(result.current.gate.data).toBeNull();
});

it('asks when a write says so as well', async () => {
  const { result, store, fail } = await open();
  fail(refused('AUTH_001'));
  act(() => result.current.ask.mutate());
  await waitFor(() => expect(store.getState().isAuthenticated).toBe(false));
});

it.each([
  ['a guardian’s browser is not set up', refused('GUARDIAN_006')],
  ['the password was wrong', refused('INVALID_EMAIL_OR_PASSWORD')],
  ['somebody may not do that', refused('AUTH_002', 403)],
  ['there is no network', new TypeError('Failed to fetch')],
])('does not when %s', async (_, error) => {
  const { result, restoreSession, fail } = await open();
  fail(error);
  const { isError } = await act(() => result.current.lock.refetch());
  expect(isError).toBe(true);
  expect(restoreSession).not.toHaveBeenCalled();
});

it('does not while nobody is signed in to begin with', async () => {
  const { result, restoreSession, fail } = await open({ isAuthenticated: false });
  fail(refused('AUTH_001'));
  const { isError } = await act(() => result.current.lock.refetch());
  expect(isError).toBe(true);
  expect(restoreSession).not.toHaveBeenCalled();
});

it('asks once in a while, not in circles, when the session is there all the same', async () => {
  const { result, restoreSession, fail } = await open({ session: 'ada' });
  fail(refused('AUTH_001'));
  await act(() => result.current.lock.refetch());
  await waitFor(() => expect(restoreSession).toHaveBeenCalledTimes(1));
  await act(() => result.current.lock.refetch());
  expect(restoreSession).toHaveBeenCalledTimes(1);

  vi.setSystemTime(Date.now() + 61_000);
  await act(() => result.current.lock.refetch());
  await waitFor(() => expect(restoreSession).toHaveBeenCalledTimes(2));
});
