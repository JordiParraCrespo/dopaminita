import { expect, it } from 'vitest';
import { at, iso, kept, lockDto, NOW, SOMEBODY_ELSE } from '@/runtime/__tests__/lock.fixtures';
import { settle } from '../settle';

/**
 * Which lock this Chrome keeps. What breaks if these fail: signing out,
 * unplugging the network, or signing in with an account that has nothing
 * blocked becomes the way around the guardians.
 */
const later = at(5).getTime();
const empty = {
  blocks: [],
  guardians: [],
  lock: { isOn: false, lockedAt: null, changesUntil: null },
};
const theirs = lockDto({ ownerId: SOMEBODY_ELSE, ...empty });

it('has nothing to keep before anybody signs in', () => {
  expect(settle(null, null, later)).toBeNull();
});

it('takes the first lock it reads, whosever it is', () => {
  expect(settle(null, theirs, later)).toEqual({ readAt: later, lock: theirs });
});

it('takes what the server says now over what it said before', () => {
  const read = lockDto({ now: iso(5), blocks: [] });
  expect(settle(kept(), read, later)).toEqual({ readAt: later, lock: read });
});

it('keeps the lock while the server says nothing', () => {
  const before = kept();
  expect(settle(before, null, later)).toBe(before);
});

it('keeps the lock when somebody else signs in', () => {
  const before = kept();
  expect(settle(before, theirs, later)).toBe(before);
});

it.each([
  ['the guardians never had the keys', { isOn: false, lockedAt: null, changesUntil: null }],
  ['a guardian let the rules change', { isOn: true, lockedAt: iso(-60), changesUntil: iso(15) }],
])('goes over to the new account when %s', (_, lock) => {
  expect(settle(kept({ lock }), theirs, later)).toEqual({ readAt: later, lock: theirs });
});

it('no longer does once the time to change the rules is over', () => {
  const before = kept({ lock: { isOn: true, lockedAt: iso(-60), changesUntil: iso(15) } });
  expect(settle(before, theirs, at(16).getTime())).toBe(before);
});

it('goes by the clock of the server: setting this computer back does not bring that time back', () => {
  const before = kept({ lock: { isOn: true, lockedAt: iso(-60), changesUntil: iso(-1) } });
  expect(settle(before, theirs, NOW.getTime())).toBe(before);
});
