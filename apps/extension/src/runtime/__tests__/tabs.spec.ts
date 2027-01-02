import { beforeEach, expect, it, vi } from 'vitest';
import { showPage } from '../tabs';
import { createFakeChrome, EXTENSION_ID, type FakeChrome } from './fake-chrome';

let fake: FakeChrome;
beforeEach(() => {
  fake = createFakeChrome();
  vi.stubGlobal('chrome', fake.chrome);
  return () => vi.unstubAllGlobals();
});
const page = (address: string) => `chrome-extension://${EXTENSION_ID}/asleep.html#${address}`;

it('opens a page that is not open', async () => {
  await showPage(page('https://x.com/'));
  expect(fake.browser.tabs.map(({ url }) => url)).toEqual([page('https://x.com/')]);
});

it('goes back to the one that is, whatever it was opened for', async () => {
  fake.browser.tabs = [
    { id: 7, url: 'https://other.com/' },
    { id: 8, url: page('https://x.com/a/post') },
  ];
  fake.browser.pages = [{ tabId: 8, windowId: 1, documentUrl: page('https://x.com/a/post') }];
  await showPage(page('https://x.com/'));

  expect(fake.browser.activeTab).toBe(8);
  expect(fake.browser.tabs).toHaveLength(2);
  expect(fake.browser.tabs[1].url).toBe(page('https://x.com/a/post'));
});
