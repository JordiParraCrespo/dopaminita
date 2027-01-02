import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createFakeChrome, type FakeChrome } from '@/runtime/__tests__/fake-chrome';
import {
  answer,
  at,
  iso,
  kept,
  lockDto,
  NOW,
  newsBlock,
  OWNER,
  requestDto,
  SOMEBODY_ELSE,
  xBlock,
} from '@/runtime/__tests__/lock.fixtures';
import { KNOWN_SITES } from '@/runtime/access';
import { deviceItem, snapshotItem } from '@/runtime/items';
import { hasLeft, readLock, registerDevice } from '../api';
import { sync } from '../sync';

vi.mock('../api', () => ({
  readLock: vi.fn(async () => null),
  hasLeft: vi.fn(async () => false),
  registerDevice: vi.fn(async () => ({ id: 'device', goodbyeToken: 'token' })),
  checkIn: vi.fn(async () => 'heard'),
}));

/**
 * One look at the lock, and a Chrome that agrees with it. What breaks if these
 * fail: everything. The sites are open while the web app says that they are not.
 */
let fake: FakeChrome;
beforeEach(() => {
  vi.clearAllMocks();
  fake = createFakeChrome();
  fake.browser.access = new Set(KNOWN_SITES);
  vi.stubGlobal('chrome', fake.chrome);
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const says = (...answers: (ReturnType<typeof lockDto> | null)[]) => {
  for (const lock of answers) vi.mocked(readLock).mockResolvedValueOnce(lock);
};
const asleep = () => fake.browser.rules.flatMap(({ condition }) => condition.requestDomains);
const opened = lockDto({
  blocks: [xBlock({ openUntil: iso(15), openRequestId: 'request' })],
  request: requestDto({ status: 'opened', answers: [answer('yes')] }),
});

it('does nothing but wait while nobody ever signed in', async () => {
  await sync();
  expect(fake.browser.rulesWritten).toBe(0);
  expect(Object.keys(fake.browser.alarms)).toEqual(['tick']);
});

it('puts the sites to sleep, the open tabs too, and goes on the list', async () => {
  fake.browser.tabs = [{ id: 1, url: 'https://x.com/home' }];
  says(lockDto());
  await sync();

  expect(asleep()).toEqual(['x.com', 'twitter.com', 'marca.com']);
  expect(fake.browser.tabs[0].url).toContain('asleep.html#https://x.com/home');
  expect(registerDevice).toHaveBeenCalledOnce();
});

it('opens what a PIN opened, and shuts it again by itself when nobody answers any more', async () => {
  says(lockDto(), opened, null);
  await sync();
  await sync();
  expect(asleep()).toEqual([]);
  expect(fake.browser.badge).toBe('15m');

  fake.browser.tabs = [{ id: 1, url: 'https://x.com/home' }];
  vi.setSystemTime(fake.browser.alarms.turn.scheduledTime);
  await sync();
  expect(asleep()).toEqual(['x.com', 'twitter.com']);
  expect(fake.browser.tabs[0].url).toContain('asleep.html');
  expect(fake.browser.badge).toBe('');
});

it('stays shut when the person signs out, or the server is down', async () => {
  says(lockDto(), null);
  await sync();
  await sync();
  expect(asleep()).toEqual(['x.com', 'twitter.com', 'marca.com']);
  expect(await snapshotItem.get()).toEqual(kept());
});

it('neither opens for another account nor says anything in its name', async () => {
  says(lockDto(), lockDto({ ownerId: SOMEBODY_ELSE, blocks: [] }));
  await sync();
  await sync();
  expect(asleep()).toEqual(['x.com', 'twitter.com', 'marca.com']);
  expect(registerDevice).toHaveBeenCalledOnce();
});

it('opens everything once the account is gone, and forgets that it was here', async () => {
  fake.browser.tabs = [{ id: 1, url: 'https://x.com/home' }];
  says(lockDto(), null);
  await sync();
  vi.mocked(hasLeft).mockResolvedValueOnce(true);
  await sync();

  expect(hasLeft).toHaveBeenCalledExactlyOnceWith(OWNER);
  expect(asleep()).toEqual([]);
  expect(fake.browser.badge).toBe('');
  expect(fake.browser.uninstallUrl).toBe('');
  expect(await snapshotItem.get()).toBeNull();
  expect(await deviceItem.get()).toBeNull();

  // There is nothing left to ask about.
  await sync();
  expect(hasLeft).toHaveBeenCalledOnce();
});

it('takes the lock of the account that follows one that is gone', async () => {
  const next = lockDto({ ownerId: SOMEBODY_ELSE, blocks: [newsBlock()] });
  says(lockDto(), next);
  await sync();
  vi.mocked(hasLeft).mockResolvedValueOnce(true);
  await sync();

  expect(asleep()).toEqual(['marca.com']);
  expect((await snapshotItem.get())?.lock.ownerId).toBe(SOMEBODY_ELSE);
  expect((await deviceItem.get())?.ownerId).toBe(SOMEBODY_ELSE);
});

it('asks whether the account is gone only while it does not answer itself', async () => {
  says(lockDto(), lockDto());
  await sync();
  await sync();
  expect(hasLeft).not.toHaveBeenCalled();
});

it('opens everything once the owner has the keys back', async () => {
  says(lockDto(), lockDto({ lock: { isOn: false, lockedAt: null, changesUntil: null } }));
  await sync();
  await sync();
  expect(asleep()).toEqual([]);
});

it('shuts the sites even when the rest fails', async () => {
  vi.spyOn(chrome.notifications, 'create').mockRejectedValue(new Error('no notifications'));
  vi.spyOn(chrome.action, 'setBadgeText').mockRejectedValue(new Error('no badge'));
  vi.mocked(registerDevice).mockRejectedValueOnce(new Error('no network'));
  says(lockDto({ request: requestDto({ answers: [answer('no')] }) }));
  await sync();
  expect(asleep()).toEqual(['x.com', 'twitter.com', 'marca.com']);
});

it('looks again after a look that failed', async () => {
  vi.spyOn(chrome.declarativeNetRequest, 'updateDynamicRules').mockRejectedValueOnce(
    new Error('not now'),
  );
  says(lockDto(), lockDto());
  await expect(sync()).rejects.toThrow('not now');
  await sync();
  expect(asleep()).toEqual(['x.com', 'twitter.com', 'marca.com']);
});

it('takes looks in turn: a slow answer from before does not undo a later one', async () => {
  let answerSlowly = (_: ReturnType<typeof lockDto>) => {};
  vi.mocked(readLock).mockReturnValueOnce(
    new Promise((resolve) => {
      answerSlowly = resolve;
    }),
  );
  says(lockDto({ now: iso(1) }));

  const first = sync();
  const second = sync();
  await vi.waitFor(() => expect(readLock).toHaveBeenCalledOnce());
  answerSlowly(opened);
  await first;
  await second;
  expect(readLock).toHaveBeenCalledTimes(2);
  expect(asleep()).toEqual(['x.com', 'twitter.com', 'marca.com']);
});

it('keeps the moment a stored lock was read, so that its time runs out', async () => {
  says(opened, null);
  await sync();
  vi.setSystemTime(at(14));
  await sync();
  expect((await snapshotItem.get())?.readAt).toBe(NOW.getTime());
  expect(asleep()).toEqual([]);
});
