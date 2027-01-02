import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createFakeChrome, EXTENSION_ID, type FakeChrome } from '@/runtime/__tests__/fake-chrome';
import { at, iso, kept, NOW, xBlock } from '@/runtime/__tests__/lock.fixtures';
import { snapshotItem } from '@/runtime/items';
import { keepShut, sweep } from '../sweep';

/**
 * The tabs that were open already, and those no rule sees. What breaks if
 * these fail: whoever keeps a tab of X open never has to ask for it.
 */
let fake: FakeChrome;
beforeEach(() => {
  fake = createFakeChrome();
  vi.stubGlobal('chrome', fake.chrome);
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const open = (...urls: string[]) => {
  fake.browser.tabs = urls.map((url, index) => ({ id: index + 1, url }));
};
const urls = () => fake.browser.tabs.map(({ url }) => url);
const asleep = (address: string) => `chrome-extension://${EXTENSION_ID}/asleep.html#${address}`;

it('takes every tab of a site to the asleep page, and no other', async () => {
  open(
    'https://x.com/home',
    'https://netflix.com/',
    'https://mobile.x.com/a?b=c#d',
    'http://x.com/',
  );
  await sweep(['x.com', 'twitter.com']);

  expect(urls()).toEqual([
    asleep('https://x.com/home'),
    'https://netflix.com/',
    asleep('https://mobile.x.com/a?b=c#d'),
    asleep('http://x.com/'),
  ]);
});

it('touches nothing when nothing is asleep: a question without sites is about every tab', async () => {
  open('https://x.com/home');
  await sweep([]);
  expect(urls()).toEqual(['https://x.com/home']);
});

it('leaves the web app be, where the guardians are', async () => {
  open('http://localhost:3000/home', 'http://localhost:8080/');
  await sweep(['localhost']);
  expect(urls()).toEqual(['http://localhost:3000/home', asleep('http://localhost:8080/')]);
});

it('goes on with the rest when one tab is gone by then', async () => {
  open('https://x.com/1', 'https://x.com/2');
  vi.spyOn(chrome.tabs, 'update').mockRejectedValueOnce(new Error('No tab with id: 1.'));
  await sweep(['x.com']);
  expect(urls()).toEqual(['https://x.com/1', asleep('https://x.com/2')]);
});

it('comes back for a page whose reader chose to stay', async () => {
  open('https://x.com/compose');
  fake.browser.refusesToLeave.add(1);
  await sweep(['x.com']);
  expect(urls()).toEqual(['https://x.com/compose']);

  fake.browser.refusesToLeave.clear();
  await sweep(['x.com']);
  expect(urls()).toEqual([asleep('https://x.com/compose')]);
});

it('does not put the asleep page itself to sleep while it is opened anew', async () => {
  fake.browser.tabs = [{ id: 1, url: asleep('https://x.com/'), pendingUrl: 'https://x.com/' }];
  await sweep(['x.com']);
  expect(urls()).toEqual([asleep('https://x.com/')]);
});

it('shuts a page that no rule saw arrive', async () => {
  await snapshotItem.set(kept());
  open('https://x.com/from-its-own-cache');
  await keepShut(1, 'https://x.com/from-its-own-cache');
  expect(urls()).toEqual([asleep('https://x.com/from-its-own-cache')]);
});

it.each([
  ['a site that is not asleep', 'https://other.com/'],
  ['a page of Chrome', 'chrome://extensions/'],
  ['our own page', asleep('https://x.com/')],
  ['a blank tab', 'about:blank'],
])('lets %s be', async (_, address) => {
  await snapshotItem.set(kept());
  open(address);
  await keepShut(1, address);
  expect(urls()).toEqual([address]);
});

it('knows by itself that the time is over, before it asks anybody', async () => {
  await snapshotItem.set(
    kept({ blocks: [xBlock({ openUntil: iso(15), openRequestId: 'request' })] }),
  );
  open('https://x.com/home');

  await keepShut(1, 'https://x.com/home');
  expect(urls()).toEqual(['https://x.com/home']);
  vi.setSystemTime(at(16));
  await keepShut(1, 'https://x.com/home');
  expect(urls()).toEqual([asleep('https://x.com/home')]);
});

it('stops nobody before there is a lock', async () => {
  open('https://x.com/home');
  await keepShut(1, 'https://x.com/home');
  expect(urls()).toEqual(['https://x.com/home']);
});
