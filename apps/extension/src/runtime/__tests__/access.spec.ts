import { beforeEach, expect, it, vi } from 'vitest';
import {
  askAccess,
  hasAccess,
  KNOWN_SITES,
  onAccessChange,
  withoutAccess,
  worksInIncognito,
} from '../access';
import { createFakeChrome, type FakeChrome } from './fake-chrome';

let fake: FakeChrome;
beforeEach(() => {
  fake = createFakeChrome();
  vi.stubGlobal('chrome', fake.chrome);
  return () => vi.unstubAllGlobals();
});

it('asks for the sites of every service at once when it is installed', () => {
  expect(KNOWN_SITES).toContain('x.com');
  expect(KNOWN_SITES).toContain('youtu.be');
  expect(new Set(KNOWN_SITES).size).toBe(KNOWN_SITES.length);
});

it('tells the sites it may not stand in front of from the others', async () => {
  fake.browser.access = new Set(['x.com']);

  expect(await withoutAccess([])).toEqual([]);
  expect(await withoutAccess(['marca.com', 'x.com', 'as.com'])).toEqual(['marca.com', 'as.com']);
  expect(await hasAccess(['x.com'])).toBe(true);
  expect(await hasAccess(['x.com', 'marca.com'])).toBe(false);
});

it.each([true, false])('asks the person for the rest: %s', async (grants) => {
  fake.browser.grants = grants;
  const heard = vi.fn();
  const stop = onAccessChange(heard);

  expect(await askAccess(['marca.com'])).toBe(grants);
  expect(await hasAccess(['marca.com'])).toBe(grants);
  expect(heard).toHaveBeenCalledTimes(grants ? 1 : 0);
  stop();
  await askAccess(['as.com']);
  expect(heard).toHaveBeenCalledTimes(grants ? 1 : 0);
});

it('knows whether Incognito windows are guarded', async () => {
  expect(await worksInIncognito()).toBe(false);
  fake.browser.incognito = true;
  expect(await worksInIncognito()).toBe(true);
});
