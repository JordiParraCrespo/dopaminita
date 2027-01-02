import { AppError, type DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { i18nReady } from '@dopaminita/frontend-web';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { AppPicker } from '@/features/locks/sections/app-picker';
import { lock } from './lock.fixtures';

beforeAll(() => i18nReady);
afterEach(cleanup);

/** Before the keys are handed over, with X on the list. */
async function show(service: Record<string, unknown>) {
  const locks = {
    get: vi.fn(async () => lock({ lock: { isOn: false, lockedAt: null, changesUntil: null } })),
    addBlock: vi.fn(async () => {}),
    removeBlock: vi.fn(async () => {}),
    ...service,
  };
  const app = { container: { get: () => locks } } as unknown as DopaminitaApp;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DopaminitaProvider app={app}>
        <AppPicker />
      </DopaminitaProvider>
    </QueryClientProvider>,
  );
  await waitFor(() => expect(isChosen('X')).toBe(true));
}
const tile = (name: string) => screen.getByRole('button', { name });
const isChosen = (name: string) => tile(name).getAttribute('aria-pressed') === 'true';
const noNetwork = () => Promise.reject(new AppError({ code: '', message: 'Failed to fetch' }));

it('says under the tiles that an app could not be added, for as long as nobody tries again', async () => {
  const addBlock = vi.fn<() => Promise<void>>(noNetwork);
  await show({ addBlock });
  expect(screen.queryByRole('alert')).toBeNull();

  fireEvent.click(tile('Instagram'));
  expect((await screen.findByRole('alert')).textContent).toContain('Could not reach the server');
  expect(isChosen('Instagram')).toBe(false);

  addBlock.mockResolvedValue();
  fireEvent.click(tile('Instagram'));
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
});

it('says it too when an app could not be taken off, and leaves it chosen', async () => {
  await show({ removeBlock: vi.fn(noNetwork) });

  fireEvent.click(tile('X'));
  expect((await screen.findByRole('alert')).textContent).toContain('Could not reach the server');
  expect(isChosen('X')).toBe(true);
});
