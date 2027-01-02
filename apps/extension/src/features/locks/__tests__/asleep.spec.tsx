import { AppError } from '@dopaminita/frontend-core';
import { i18nReady } from '@dopaminita/frontend-web';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { AsleepScreen } from '@/features/locks/screens/asleep';
import { SiteLock } from '@/features/locks/sections/site-lock';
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

/**
 * What Chrome shows in place of a site that is asleep, which is where
 * somebody decides whether to ask for it or to let it go.
 */
const replace = vi.fn();
beforeAll(() => i18nReady);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  vi.stubGlobal('location', { ...window.location, replace });
});
afterEach(() => {
  cleanup();
  replace.mockClear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const ADDRESS = new URL('https://x.com/home?a=1');
const page = (address: URL | null = ADDRESS) => (
  <AsleepScreen address={address}>{address ? <SiteLock address={address} /> : null}</AsleepScreen>
);
const heading = (name: string) => screen.findByRole('heading', { name, level: 1 });
const openX = xBlock({ openUntil: iso(15), openRequestId: 'request' });

it('says what sleeps with nobody signed in, from what the worker keeps', async () => {
  await show(<AsleepScreen address={ADDRESS}>sign in here</AsleepScreen>);

  expect(await heading('X is asleep')).toBeTruthy();
  expect(
    screen.getByText('Your guardians hold the key. Sign in to ask them for a PIN.'),
  ).toBeTruthy();
  expect(screen.getByText('sign in here')).toBeTruthy();
});

it('lets them in when the worker keeps no lock any more', async () => {
  await show(<AsleepScreen address={ADDRESS}>sign in here</AsleepScreen>, { stored: null });

  expect(await heading('x.com is awake')).toBeTruthy();
  expect(screen.queryByText('sign in here')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Go to x.com' }));
  await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(ADDRESS));
});

it('asks for what keeps this site asleep, and for nothing else', async () => {
  const { locks, looked } = await show(page(), { server: lockDto() });
  const send = await screen.findByRole('button', { name: 'Ask my guardians' });

  expect(screen.getByRole('button', { name: 'X' }).getAttribute('aria-pressed')).toBe('true');
  expect(screen.queryByRole('button', { name: 'News' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '30 min' }));
  fireEvent.click(send);

  await waitFor(() => expect(looked).toHaveBeenCalled());
  expect(locks.ask.mock.calls[0][0]).toEqual({
    kind: 'open',
    blockIds: ['x'],
    minutes: 30,
    reason: '',
    source: 'chrome',
  });
});

it('asks for both when two things keep it asleep, and calls it by its address', async () => {
  // The second was added on the phone a moment ago, and the worker has not looked since.
  const both = lockDto({ blocks: [xBlock(), newsBlock({ domains: ['x.com'] })] });
  const { locks } = await show(page(), { server: both });

  expect(await heading('x.com is asleep')).toBeTruthy();
  fireEvent.click(await screen.findByRole('button', { name: 'Ask my guardians' }));
  await waitFor(() => expect(locks.ask).toHaveBeenCalled());
  expect(locks.ask.mock.calls[0][0].blockIds).toEqual(['x', 'news']);
});

it('goes in once the PIN is right, after Chrome lets it through', async () => {
  const waiting = lockDto({ request: requestDto({ answers: [answer('yes')] }) });
  const { locks, looked, says } = await show(page(), { server: waiting });
  const field = await screen.findByLabelText<HTMLInputElement>('Ask Mum for the PIN');
  locks.openWithPin.mockImplementation(async () => says(lockDto({ blocks: [openX] })));
  looked.mockImplementation(async () => {
    expect(replace).not.toHaveBeenCalled();
  });
  fireEvent.change(field, { target: { value: '4711' } });

  await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(ADDRESS));
  expect(locks.openWithPin).toHaveBeenCalledExactlyOnceWith('request', '4711');
  expect(looked).toHaveBeenCalled();
});

it('starts the next request without what went wrong with the last', async () => {
  const waiting = lockDto({ request: requestDto({ answers: [answer('yes')] }) });
  const { locks, says } = await show(page(), { server: waiting });
  locks.openWithPin.mockRejectedValue(new AppError({ code: 'REQUEST_003', message: 'over' }));
  fireEvent.change(await screen.findByLabelText('Ask Mum for the PIN'), {
    target: { value: '4711' },
  });
  expect(await screen.findByRole('alert')).toBeTruthy();

  says(lockDto({ request: requestDto({ id: 'next' }) }));
  fireEvent.click(screen.getByRole('button', { name: 'Never mind' }));
  expect(await screen.findByRole('heading', { name: 'Waiting for Mum' })).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('offers the way in, and does not take it, when it was awake to begin with', async () => {
  const awake = { blocks: [openX] };
  await show(page(), { stored: kept(awake), server: lockDto(awake) });

  expect(await heading('X is awake')).toBeTruthy();
  const enter = await screen.findByRole('button', { name: 'Go to X' });
  expect(replace).not.toHaveBeenCalled();
  fireEvent.click(enter);
  await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(ADDRESS));
});

it('stays when the tab is in the background', async () => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  const waiting = lockDto({ request: requestDto({ answers: [answer('yes')] }) });
  const { locks, says } = await show(page(), { server: waiting });
  const field = await screen.findByLabelText<HTMLInputElement>('Ask Mum for the PIN');
  locks.openWithPin.mockImplementation(async () => says(lockDto({ blocks: [openX] })));
  fireEvent.change(field, { target: { value: '4711' } });

  expect(await screen.findByRole('button', { name: 'Go to X' })).toBeTruthy();
  expect(replace).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

it.each([
  ['no address', null],
  ['a site of nobody', new URL('https://netflix.com/')],
])('has nobody asleep for %s', async (_, address) => {
  await show(page(address), { server: lockDto() });
  expect(await heading('Nobody is asleep here')).toBeTruthy();
});

it('keeps the site asleep for a second account, and says why', async () => {
  const { logout } = await show(page(), {
    server: lockDto({ ownerId: SOMEBODY_ELSE, blocks: [] }),
  });
  expect(await screen.findByText('This Chrome has other guardians')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /Go to|Ask/ })).toBeNull();
  expect(replace).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await waitFor(() => expect(logout).toHaveBeenCalledOnce());
});

it('says that it could not ask, and asks again', async () => {
  const { says } = await show(page(), {
    server: new AppError({ code: 'NETWORK_ERROR', message: 'offline' }),
  });
  const again = await screen.findByRole('button', { name: 'Try again' });
  says(lockDto());
  fireEvent.click(again);

  expect(await screen.findByRole('button', { name: 'Ask my guardians' })).toBeTruthy();
});
