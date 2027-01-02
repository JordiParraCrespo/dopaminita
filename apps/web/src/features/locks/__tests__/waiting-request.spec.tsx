import type { LockEntity } from '@dopaminita/frontend-consumer';
import { AppError, type DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { i18nReady } from '@dopaminita/frontend-web';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { WaitingRequest } from '@/features/locks/sections/waiting-request';
import { at, guardianDto, lock, NOW, requestDto } from './lock.fixtures';

beforeAll(() => i18nReady);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const guardians = [guardianDto(), guardianDto({ id: 'nil', name: 'Nil', character: 'nil' })];
const yes = (guardianId: string, minutes = 10) => ({
  guardianId,
  answer: 'yes' as const,
  message: '',
  answeredAt: NOW.toISOString(),
  pinUntil: at(minutes).toISOString(),
});
const no = (guardianId: string) => ({ ...yes(guardianId), answer: 'no' as const, pinUntil: null });

let client: QueryClient;
function show(entity: LockEntity, service: Record<string, unknown> = {}) {
  client = new QueryClient();
  const locks = {
    get: vi.fn(async () => entity),
    openWithPin: vi.fn(async () => {}),
    openAlone: vi.fn(async () => {}),
    ...service,
  };
  const app = { container: { get: () => locks } } as unknown as DopaminitaApp;
  render(
    <QueryClientProvider client={client}>
      <DopaminitaProvider app={app}>
        <WaitingRequest />
      </DopaminitaProvider>
    </QueryClientProvider>,
  );
  return locks;
}
const wrong = (attemptsLeft: number) =>
  Object.assign(new AppError({ code: 'REQUEST_004', message: 'Wrong PIN' }), {
    problem: { attemptsLeft },
  });
const button = (name: string | RegExp) => screen.findByRole<HTMLButtonElement>('button', { name });

it('names whoever can still say yes, and when they may be reminded', async () => {
  show(lock({ guardians, request: requestDto({ answers: [no('nil')] }) }));

  expect(await screen.findByRole('heading', { name: 'Waiting for Mum' })).toBeTruthy();
  expect(screen.getByText('Nil said no. The others can still say yes.')).toBeTruthy();
  expect((await button('Remind them in 9:00')).disabled).toBe(true);
  expect(screen.queryByLabelText(/for the PIN/)).toBeNull();
});

it('asks for the PIN as soon as somebody has one, and only for that', async () => {
  show(lock({ guardians, request: requestDto({ answers: [yes('mum'), no('nil')] }) }));

  expect(await screen.findByLabelText('Ask Mum for the PIN')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Remind/ })).toBeNull();
  expect(screen.queryByText(/If nobody answers/)).toBeNull();
});

it('tries the PIN against its request and counts down the tries', async () => {
  const locks = show(lock({ guardians, request: requestDto({ answers: [yes('mum')] }) }), {
    openWithPin: vi.fn(async () => Promise.reject(wrong(4))),
  });
  const field = await screen.findByLabelText<HTMLInputElement>('Ask Mum for the PIN');
  fireEvent.change(field, { target: { value: '1111' } });

  await waitFor(() =>
    expect(screen.getByRole('alert').textContent).toBe('That is not it. 4 tries left.'),
  );
  expect(locks.openWithPin).toHaveBeenCalledExactlyOnceWith('request', '1111');
});

it('says that the last try took the PIN away, until somebody gives a new one', async () => {
  const withPin = lock({ guardians, request: requestDto({ answers: [yes('mum')] }) });
  const get = vi.fn(async () => withPin);
  show(withPin, {
    get,
    openWithPin: vi.fn(async () => {
      get.mockResolvedValue(lock({ guardians, request: requestDto() }));
      throw wrong(0);
    }),
  });
  fireEvent.change(await screen.findByLabelText('Ask Mum for the PIN'), {
    target: { value: '1111' },
  });

  expect(await screen.findByRole('heading', { name: 'Waiting for Mum or Nil' })).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toBe('Too many tries. Ask for a new PIN.');

  get.mockResolvedValue(withPin);
  await act(() => client.invalidateQueries());
  expect(await screen.findByLabelText('Ask Mum for the PIN')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('starts the next request without what went wrong with the last', async () => {
  const get = vi.fn(async () =>
    lock({ guardians, request: requestDto({ answers: [yes('mum')] }) }),
  );
  show(lock(), { get, openWithPin: vi.fn(async () => Promise.reject(wrong(4))) });
  fireEvent.change(await screen.findByLabelText('Ask Mum for the PIN'), {
    target: { value: '1111' },
  });
  expect((await screen.findByRole('alert')).textContent).toBe('That is not it. 4 tries left.');

  get.mockResolvedValue(lock({ guardians, request: requestDto({ id: 'next' }) }));
  await act(() => client.invalidateQueries());
  expect(await screen.findByRole('heading', { name: 'Waiting for Mum or Nil' })).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('forgets a PIN that ran out', async () => {
  show(lock({ guardians, request: requestDto({ answers: [yes('mum', 0)] }) }));

  expect(await screen.findByRole('heading', { name: 'Waiting for Mum or Nil' })).toBeTruthy();
  expect(screen.queryByLabelText(/for the PIN/)).toBeNull();
});

it('opens without a PIN only once nobody answered for a day', async () => {
  show(lock({ guardians, request: requestDto() }));
  expect(
    await screen.findByText('If nobody answers, you can open it yourself in 24 hours.'),
  ).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Open it without a PIN' })).toBeNull();
  cleanup();

  const locks = show(
    lock({ guardians, request: requestDto({ aloneAt: NOW.toISOString(), nextNudgeAt: null }) }),
  );
  fireEvent.click(await button('Open it without a PIN'));
  await waitFor(() => expect(locks.openAlone).toHaveBeenCalledExactlyOnceWith('request'));
});

it('shows nothing when nothing waits', async () => {
  const locks = show(lock({ request: requestDto({ status: 'cancelled' }) }));
  await waitFor(() => expect(locks.get).toHaveBeenCalled());
  expect(screen.queryByRole('heading')).toBeNull();
});
