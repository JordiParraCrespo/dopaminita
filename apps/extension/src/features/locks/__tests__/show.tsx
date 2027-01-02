import type { LockResponseDto } from '@dopaminita/api-client';
import { toLock } from '@dopaminita/frontend-consumer';
import type { DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { vi } from 'vitest';
import { createStore } from 'zustand';
import { createFakeChrome, type FakeChrome } from '@/runtime/__tests__/fake-chrome';
import { kept } from '@/runtime/__tests__/lock.fixtures';
import { listen } from '@/runtime/messaging';

export interface Shown {
  fake: FakeChrome;
  locks: Record<'get' | 'ask' | 'openWithPin' | 'openAlone' | 'close' | 'cancel' | 'nudge', Mock>;
  logout: Mock;
  /** How often the worker was asked to look at the lock again. */
  looked: Mock;
  /** What the server answers from here on. */
  says(lock: LockResponseDto | Error): void;
}
type Mock = ReturnType<typeof vi.fn>;

/**
 * A page of the extension: what the worker keeps in `stored`, what the server
 * answers in `server`. Nobody is signed in without a server.
 */
export async function show(
  page: ReactNode,
  {
    stored = kept(),
    server,
    fake = createFakeChrome(),
  }: {
    stored?: ReturnType<typeof kept> | null;
    server?: LockResponseDto | Error;
    fake?: FakeChrome;
  } = {},
): Promise<Shown> {
  vi.stubGlobal('chrome', fake.chrome);
  const looked = vi.fn(async () => undefined);
  fake.as('worker');
  listen({ 'lock/changed': looked });
  fake.as('page');
  if (stored) await chrome.storage.local.set({ lock: stored });

  let answer = server;
  const done = () => vi.fn(async () => {});
  const locks = {
    get: vi.fn(async () => {
      if (!answer || answer instanceof Error) throw answer ?? new Error('nobody is signed in');
      return toLock(answer, Date.now());
    }),
    ask: done(),
    openWithPin: done(),
    openAlone: done(),
    close: done(),
    cancel: done(),
    nudge: done(),
  };
  const logout = done();
  const app = {
    auth: { store: createStore(() => ({ isAuthenticated: server !== undefined })), logout },
    container: { get: () => locks },
  } as unknown as DopaminitaApp;

  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DopaminitaProvider app={app}>{page}</DopaminitaProvider>
    </QueryClientProvider>,
  );
  return {
    fake,
    locks,
    logout,
    looked,
    says: (lock) => {
      answer = lock;
    },
  };
}
