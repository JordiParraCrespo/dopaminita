import { AnswerEntity, GuardianshipEntity, RequestEntity } from '@dopaminita/frontend-consumer';
import type { DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { i18nReady } from '@dopaminita/frontend-web';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { RequestCard } from '@/features/guardianship/sections/request-card';

beforeAll(() => i18nReady);
afterEach(cleanup);

const now = new Date('2027-01-02T10:00:00Z');
const inMinutes = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
const mum = { id: 'mum', name: 'Mum', character: 'bruna' } as const;
const nil = { id: 'nil', name: 'Nil', character: 'nil' } as const;
const yes = (id: string, minutes: number) =>
  new AnswerEntity(id, 'yes', '', now, inMinutes(minutes));
const no = (id: string) => new AnswerEntity(id, 'no', 'walk', now, null);

const pageWith = (answers: AnswerEntity[], isWaiting = true, requestId = 'request') =>
  new GuardianshipEntity(
    { ...mum, locale: 'en', email: null, hasPush: false },
    'Alex',
    true,
    now,
    null,
    [],
    new RequestEntity(
      requestId,
      'open',
      isWaiting ? 'waiting' : 'cancelled',
      [{ id: 'x', name: 'X', service: 'x' }],
      30,
      'A friend sent me a thread',
      'web',
      now,
      answers,
      null,
      null,
      null,
      null,
      null,
    ),
    [mum, nil],
    [],
    [],
    null,
    '',
    0,
  );

function show(page: GuardianshipEntity) {
  const service = {
    approve: vi.fn(async () => ({ pin: '0481', expiresAt: inMinutes(10) })),
    decline: vi.fn(async () => {}),
  };
  const app = { container: { get: () => service } } as unknown as DopaminitaApp;
  const client = new QueryClient();
  const card = (next: GuardianshipEntity) => (
    <QueryClientProvider client={client}>
      <DopaminitaProvider app={app}>
        <RequestCard page={next} now={now} />
      </DopaminitaProvider>
    </QueryClientProvider>
  );
  const { rerender } = render(card(page));
  return { service, update: (next: GuardianshipEntity) => rerender(card(next)) };
}
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

it('says what is asked and why, and shows the PIN to whoever says yes', async () => {
  const { service, update } = show(pageWith([]));
  expect(screen.getByText('A friend sent me a thread')).toBeTruthy();
  expect(screen.getByText('30 minutes')).toBeTruthy();

  press('Give a PIN');
  await waitFor(() => expect(service.approve).toHaveBeenCalledExactlyOnceWith('mum', 'request'));
  update(pageWith([yes('mum', 10)]));

  // A PIN may start with a zero, and somebody reads it out loud.
  await waitFor(() => expect(document.body.textContent?.replace(/\s/g, '')).toContain('0481'));
});

it('cannot show again a PIN that another page made, so it offers a new one', () => {
  show(pageWith([yes('mum', 10)]));
  expect(document.body.textContent).not.toMatch(/\d{4}/);
  expect(screen.getByRole('button', { name: 'Make a new one' })).toBeTruthy();
});

it('stops showing its PIN once another page of theirs made a newer one', async () => {
  const { update } = show(pageWith([]));
  press('Give a PIN');
  const text = () => document.body.textContent?.replace(/\s/g, '');
  update(pageWith([yes('mum', 10)]));
  await waitFor(() => expect(text()).toContain('0481'));

  update(pageWith([yes('mum', 12)]));
  expect(text()).not.toContain('0481');
  expect(screen.getByRole('button', { name: 'Make a new one' })).toBeTruthy();
});

it('says no with a ready answer, or none', async () => {
  const { service } = show(pageWith([]));
  press('Not now');
  const dialog = within(await screen.findByRole('dialog'));
  fireEvent.click(dialog.getByRole('button', { name: /Go for a walk/ }));
  await waitFor(() =>
    expect(service.decline).toHaveBeenCalledExactlyOnceWith('mum', 'request', 'walk'),
  );
});

it('lets a no become a yes', () => {
  show(pageWith([no('mum')]));
  expect(screen.queryByRole('button', { name: 'Not now' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Changed your mind? Give a PIN' })).toBeTruthy();
});

it('tells what the others said, but not of a PIN that ran out', () => {
  const { update } = show(pageWith([yes('nil', 5)]));
  expect(document.body.textContent).toMatch(/Nil/);
  update(pageWith([yes('nil', 0)]));
  expect(document.body.textContent).not.toMatch(/Nil/);
});

it('starts the next request without the PIN or the trouble of the last', async () => {
  const { service, update } = show(pageWith([]));
  service.approve.mockRejectedValueOnce(new Error('no network'));
  press('Give a PIN');
  expect(await screen.findByRole('alert')).toBeTruthy();

  update(pageWith([], false));
  update(pageWith([], true, 'next'));
  expect(screen.queryByRole('alert')).toBeNull();
  press('Give a PIN');
  await waitFor(() => expect(service.approve).toHaveBeenLastCalledWith('mum', 'next'));
  update(pageWith([yes('mum', 10)], true, 'next'));
  await waitFor(() => expect(document.body.textContent?.replace(/\s/g, '')).toContain('0481'));

  update(pageWith([yes('mum', 10)], true, 'the one after'));
  expect(document.body.textContent).not.toMatch(/0\s*4\s*8\s*1/);
});

it('goes away with the request', () => {
  show(pageWith([], false));
  expect(screen.queryByRole('button')).toBeNull();
});
