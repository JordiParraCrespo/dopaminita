import { beforeEach, expect, it, vi } from 'vitest';
import { createFakeChrome, EXTENSION_ID, type FakeChrome } from '@/runtime/__tests__/fake-chrome';
import { rulesFor, shut } from '../rules';

/**
 * What Chrome itself refuses, with this extension stopped. What breaks if
 * these fail: a blocked site opens, a site nobody blocked does not, or every
 * minute Chrome throws its cache away.
 */
let fake: FakeChrome;
beforeEach(() => {
  fake = createFakeChrome();
  vi.stubGlobal('chrome', fake.chrome);
  return () => vi.unstubAllGlobals();
});

const sites = () =>
  Object.fromEntries(
    fake.browser.rules.map(({ action, condition }) => [action.type, condition.requestDomains]),
  );

it('has no rule when nothing is asleep: one without a site would hold for every site', () => {
  expect(rulesFor([], [])).toEqual([]);
});

it('answers a site with the asleep page, and tells it the whole address', () => {
  const [rule, ...others] = rulesFor(['x.com', 'twitter.com'], []);

  expect(others).toEqual([]);
  expect(rule.action.redirect?.regexSubstitution).toBe(
    `chrome-extension://${EXTENSION_ID}/asleep.html#\\0`,
  );
  expect(rule.condition).toMatchObject({
    requestDomains: ['x.com', 'twitter.com'],
    resourceTypes: ['main_frame'],
  });
});

it('refuses a site it has no access to, which it cannot answer', () => {
  const [page, refusal] = rulesFor(['x.com', 'marca.com'], ['marca.com']);

  expect(page.condition.requestDomains).toEqual(['x.com']);
  expect(refusal.action.type).toBe('block');
  expect(refusal.condition.requestDomains).toEqual(['marca.com']);
});

it('leaves the pages the guardians answer from alone, whatever was blocked', () => {
  for (const { condition } of rulesFor(['x.com', 'localhost'], ['localhost'])) {
    expect(condition.excludedRequestDomains).toEqual(['localhost']);
  }
});

it('shuts and opens as the lock says', async () => {
  fake.browser.access = new Set(['x.com']);

  await shut(['x.com', 'marca.com']);
  expect(sites()).toEqual({ redirect: ['x.com'], block: ['marca.com'] });
  await shut(['marca.com']);
  expect(sites()).toEqual({ block: ['marca.com'] });
  await shut([]);
  expect(sites()).toEqual({});
});

it('goes from a refusal to our page once the person lets us in', async () => {
  await shut(['marca.com']);
  fake.browser.access.add('marca.com');
  await shut(['marca.com']);

  expect(sites()).toEqual({ redirect: ['marca.com'] });
});

it('does not write the same rules twice', async () => {
  fake.browser.access = new Set(['x.com']);
  await shut(['x.com', 'marca.com']);
  await shut(['x.com', 'marca.com']);

  expect(fake.browser.rulesWritten).toBe(1);
});
