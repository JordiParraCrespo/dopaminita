import { toLock } from '@dopaminita/frontend-consumer/lock';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createFakeChrome, type FakeChrome } from '@/runtime/__tests__/fake-chrome';
import {
  answer,
  at,
  iso,
  lockDto,
  MINUTE,
  NOW,
  newsBlock,
  requestDto,
  xBlock,
} from '@/runtime/__tests__/lock.fixtures';
import { badgeOf, pace, showBadge } from '../pace';

/**
 * When this Chrome looks at the lock again, with its worker stopped in
 * between. What breaks if these fail: a site stays open after its time, or a
 * PIN that is there is not said.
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

const lock = (change: Parameters<typeof lockDto>[0] = {}, readAt = NOW.getTime()) =>
  toLock(lockDto(change), readAt);
const openFor = (minutes: number) => xBlock({ openUntil: iso(minutes), openRequestId: 'request' });

it('looks every minute, signed in or not', async () => {
  await pace(null, NOW);
  expect(fake.browser.alarms).toMatchObject({ tick: { periodInMinutes: 1 } });
  await pace(lock(), NOW);
  expect(fake.browser.alarms).toMatchObject({ tick: { periodInMinutes: 1 } });
});

it('looks twice as often while a guardian may answer, and only then', async () => {
  await pace(lock({ request: requestDto() }), NOW);
  expect(fake.browser.alarms.tick.periodInMinutes).toBe(0.5);
  await pace(lock({ request: requestDto({ status: 'cancelled' }) }), NOW);
  expect(fake.browser.alarms.tick.periodInMinutes).toBe(1);
});

it('leaves an alarm alone that is set already: setting it again would put it off for ever', async () => {
  const waiting = lock({ request: requestDto(), blocks: [openFor(15)] });
  await pace(waiting, NOW);
  const create = vi.spyOn(chrome.alarms, 'create');
  vi.setSystemTime(at(0.4));
  await pace(waiting, at(0.4));

  expect(create).not.toHaveBeenCalled();
});

it('wakes up when the first of what is open has to be shut', async () => {
  await pace(lock({ blocks: [openFor(30), newsBlock({ openUntil: iso(15) })] }), NOW);
  expect(fake.browser.alarms.turn.scheduledTime).toBe(at(15).getTime());
});

it('wakes up on time on a computer whose clock is wrong', async () => {
  const slow = NOW.getTime() - 7 * MINUTE;
  await pace(lock({ blocks: [openFor(15)] }, slow), NOW);
  expect(fake.browser.alarms.turn.scheduledTime).toBe(slow + 15 * MINUTE);
});

it('forgets that moment once there is nothing to shut', async () => {
  await pace(lock({ blocks: [openFor(15)] }), NOW);
  await pace(lock(), NOW);
  expect(fake.browser.alarms).not.toHaveProperty('turn');
  await pace(lock({ blocks: [openFor(15)] }), NOW);
  await pace(null, NOW);
  expect(fake.browser.alarms).not.toHaveProperty('turn');
});

it.each([
  ['nothing is going on', {}, ''],
  ['a request waits', { request: requestDto() }, ''],
  ['a guardian has a PIN', { request: requestDto({ answers: [answer('yes')] }) }, 'PIN'],
  [
    'that PIN ran out',
    { request: requestDto({ answers: [answer('yes', { pinUntil: iso(-1) })] }) },
    '',
  ],
  ['a guardian said no', { request: requestDto({ answers: [answer('no')] }) }, ''],
  ['something is open', { blocks: [openFor(15)] }, '15m'],
  ['two things are open', { blocks: [openFor(30), newsBlock({ openUntil: iso(4.2) })] }, '5m'],
  ['its last seconds run', { blocks: [openFor(0.1)] }, '1m'],
  [
    'something is open and a PIN for more is there',
    { blocks: [openFor(15), newsBlock()], request: requestDto({ answers: [answer('yes')] }) },
    'PIN',
  ],
])('says on the button, when %s: %s', async (_, change, text) => {
  expect(badgeOf(lock(change), NOW)).toBe(text);
  await showBadge(lock(change), NOW);
  expect(fake.browser.badge).toBe(text);
});
