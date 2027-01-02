import { i18nReady } from '@dopaminita/frontend-web';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { PopupScreen } from '@/features/locks/screens/popup';
import {
  answer,
  iso,
  kept,
  lockDto,
  NOW,
  newsBlock,
  requestDto,
  SOMEBODY_ELSE,
  xBlock,
} from '@/runtime/__tests__/lock.fixtures';
import { show } from './show';

/** The lock at a glance. What breaks if these fail: no way to ask, or to lock again, in two clicks. */
beforeAll(() => i18nReady);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const open = (minutes: number, openRequestId = 'request') => ({
  openUntil: iso(minutes),
  openRequestId,
});
const popup = (lock = lockDto()) =>
  show(<PopupScreen />, { stored: { ...kept(), lock }, server: lock });
const button = (name: string | RegExp) => screen.findByRole<HTMLButtonElement>('button', { name });

it('sends whoever has nothing locked yet to where that is done', async () => {
  const { fake } = await popup(
    lockDto({ lock: { isOn: false, lockedAt: null, changesUntil: null }, blocks: [] }),
  );
  fireEvent.click(await button('Finish setting it up'));
  await waitFor(() =>
    expect(fake.browser.tabs.map(({ url }) => url)).toEqual(['http://localhost:3000/home']),
  );
});

it('asks for what is chosen, and chooses nothing by itself when there are several', async () => {
  const { locks } = await popup();
  const send = await button('Ask my guardians');
  expect(send.disabled).toBe(true);

  fireEvent.click(await button('News'));
  fireEvent.change(screen.getByRole('textbox'), { target: { value: ' The match ' } });
  fireEvent.click(send);
  await waitFor(() =>
    expect(locks.ask.mock.calls[0][0]).toMatchObject({
      blockIds: ['news'],
      minutes: 15,
      reason: 'The match',
    }),
  );
});

it('waits with the person, whatever page they asked on', async () => {
  await popup(lockDto({ request: requestDto({ source: 'iphone', answers: [answer('yes')] }) }));
  expect(await screen.findByLabelText('Ask Mum for the PIN')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Ask my guardians' })).toBeNull();
});

it('counts down what is open, and locks it at once', async () => {
  const { locks, looked } = await popup(lockDto({ blocks: [xBlock(open(15))] }));
  expect(await screen.findByText('X is open')).toBeTruthy();
  expect(screen.getByText('15:00')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Ask/ })).toBeNull();

  fireEvent.click(await button('Lock it now'));
  await waitFor(() => expect(looked).toHaveBeenCalled());
  expect(locks.close.mock.calls[0][0]).toBe('request');
});

it('ends each thing on its own when they were opened one by one', async () => {
  const { locks } = await popup(
    lockDto({ blocks: [xBlock(open(15)), newsBlock(open(5, 'another'))] }),
  );
  const ends = await screen.findAllByRole('button', { name: 'Lock it now' });
  expect(ends).toHaveLength(2);
  fireEvent.click(ends[1]);
  await waitFor(() => expect(locks.close.mock.calls[0][0]).toBe('another'));
});

it('keeps asking for more out of the way while something is open', async () => {
  await popup(lockDto({ blocks: [xBlock(open(15)), newsBlock()] }));
  const more = await button('Ask to open something');
  expect(screen.queryByRole('button', { name: 'News' })).toBeNull();

  fireEvent.click(more);
  expect((await button('News')).getAttribute('aria-pressed')).toBe('true');
  expect(screen.queryByRole('button', { name: 'X' })).toBeNull();
});

it('says what went wrong when locking again fails, and has the worker look all the same', async () => {
  const { locks, looked } = await popup(lockDto({ blocks: [xBlock(open(15))] }));
  // The server may have done it, and its answer got lost.
  locks.close.mockRejectedValue(new Error('offline'));
  fireEvent.click(await button('Lock it now'));
  expect((await screen.findByRole('alert')).textContent).toBeTruthy();
  expect(looked).toHaveBeenCalledOnce();
});

it('opens nothing for a second account', async () => {
  await show(<PopupScreen />, { server: lockDto({ ownerId: SOMEBODY_ELSE }) });
  expect(await screen.findByText('This Chrome has other guardians')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Ask my guardians' })).toBeNull();
});
