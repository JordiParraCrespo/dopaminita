import { i18nReady } from '@dopaminita/frontend-web';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { Doorways } from '@/features/locks/sections/doorways';
import { createFakeChrome, EXTENSION_ID } from '@/runtime/__tests__/fake-chrome';
import { kept, lockDto, NOW, newsBlock } from '@/runtime/__tests__/lock.fixtures';
import { show } from './show';

/** The ways around the lock that Chrome leaves open. What breaks if these fail: nobody knows of them. */
beforeAll(() => i18nReady);
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function doorways({
  access = [] as string[],
  incognito = false,
  lock = lockDto(),
}: Partial<{ access: string[]; incognito: boolean; lock: ReturnType<typeof lockDto> }> = {}) {
  const fake = createFakeChrome();
  fake.browser.access = new Set(access);
  fake.browser.incognito = incognito;
  await show(<Doorways />, { stored: { ...kept(), lock }, server: lock, fake });
  return fake.browser;
}
const ALL = ['x.com', 'twitter.com', 'marca.com'];

it('asks for the sites it is not let in to, and stops once it is', async () => {
  const browser = await doorways({ access: ['x.com', 'twitter.com'], incognito: true });
  expect(await screen.findByText('On marca.com you see an error instead of me.')).toBeTruthy();

  fireEvent.click(screen.getByRole('button', { name: 'Let me in' }));
  await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
  expect(browser.access).toEqual(new Set(ALL));
});

it('goes on saying it when the person says no', async () => {
  const browser = await doorways({ access: ['x.com', 'twitter.com'], incognito: true });
  browser.grants = false;
  fireEvent.click(await screen.findByRole('button', { name: 'Let me in' }));
  await Promise.resolve();
  expect(screen.getByText('On marca.com you see an error instead of me.')).toBeTruthy();
});

it('names two sites of many', async () => {
  const many = newsBlock({ domains: ['as.com', 'marca.com', 'sport.es', 'elpais.com'] });
  await doorways({ incognito: true, lock: lockDto({ blocks: [many] }) });
  expect(
    await screen.findByText('On as.com and marca.com you see an error instead of me.'),
  ).toBeTruthy();
});

it('shows where Incognito is switched on, which only the person can do', async () => {
  const browser = await doorways({ access: ALL });
  fireEvent.click(await screen.findByRole('button', { name: 'Guard it' }));
  await waitFor(() =>
    expect(browser.tabs.map(({ url }) => url)).toEqual([`chrome://extensions/?id=${EXTENSION_ID}`]),
  );
});

it.each([
  ['there is no way around', { access: ALL, incognito: true }],
  [
    'nothing is locked yet',
    { lock: lockDto({ lock: { isOn: false, lockedAt: null, changesUntil: null } }) },
  ],
  ['nothing is blocked', { lock: lockDto({ blocks: [] }) }],
])('says nothing when %s', async (_, given) => {
  await doorways(given);
  await new Promise((resolve) => setTimeout(resolve, 30));
  expect(document.body.textContent).toBe('');
});
