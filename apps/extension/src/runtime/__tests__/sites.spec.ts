import { beforeEach, expect, it, vi } from 'vitest';
import { asleepUrl, covers, refusedAddress, sitePattern } from '../sites';
import { createFakeChrome, EXTENSION_ID } from './fake-chrome';

/**
 * Which addresses a site has, and the one the asleep page is opened for. What
 * breaks if these fail: `m.youtube.com` is the way around `youtube.com`, or a
 * link on any web page runs a script of its own in the extension.
 */
beforeEach(() => {
  vi.stubGlobal('chrome', createFakeChrome().chrome);
  return () => vi.unstubAllGlobals();
});

it.each([
  ['the site itself', 'x.com', true],
  ['a part of it', 'mobile.x.com', true],
  ['a part of a part', 'a.b.x.com', true],
  ['another site that ends the same', 'netflix.com', false],
  ['another site that starts the same', 'x.com.evil.com', false],
  ['nothing', '', false],
])('covers %s: %s', (_, host, isCovered) => {
  expect(covers(['instagram.com', 'x.com'], host)).toBe(isCovered);
});

it('covers nothing when nothing is asleep', () => {
  expect(covers([], 'x.com')).toBe(false);
});

it('asks Chrome for a site with all its parts, over http too', () => {
  expect(sitePattern('x.com')).toBe('*://*.x.com/*');
});

it('keeps the whole address that was refused, its own # included', () => {
  const address = 'https://x.com/home?a=1&b=%20#top';
  const page = asleepUrl(address);

  expect(page).toBe(`chrome-extension://${EXTENSION_ID}/asleep.html#${address}`);
  expect(refusedAddress(new URL(page).hash)?.href).toBe(address);
});

it.each([
  '',
  '#',
  '#x.com',
  '#javascript:alert(1)',
  '#data:text/html,<script>alert(1)</script>',
  '#chrome://settings/',
  '#file:///etc/passwd',
  `#chrome-extension://${EXTENSION_ID}/options.html`,
])('goes nowhere for %s', (hash) => {
  expect(refusedAddress(hash)).toBeNull();
});
