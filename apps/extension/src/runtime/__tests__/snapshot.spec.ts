import { beforeEach, expect, it, vi } from 'vitest';
import { snapshotItem } from '../items';
import { standing } from '../snapshot';
import { createFakeChrome, type FakeChrome } from './fake-chrome';
import { at, iso, kept, MINUTE, NOW, xBlock } from './lock.fixtures';

let fake: FakeChrome;
beforeEach(() => {
  fake = createFakeChrome();
  vi.stubGlobal('chrome', fake.chrome);
  return () => vi.unstubAllGlobals();
});

const open = { blocks: [xBlock({ openUntil: iso(15), openRequestId: 'request' })] };

it('reads a stored lock at the time it is now, not at the time it was stored', () => {
  const later = standing(kept(open), at(20).getTime());

  expect(later.now).toEqual(at(20));
  expect(later.lock.lockedDomains(later.now)).toEqual(['x.com', 'twitter.com']);
});

it('goes by the server: a computer an hour slow does not stay open an hour longer', () => {
  const hour = 60 * MINUTE;
  const snapshot = { ...kept(open), readAt: NOW.getTime() - hour };

  const early = standing(snapshot, at(14).getTime() - hour);
  expect(early.lock.lockedDomains(early.now)).toEqual([]);
  const over = standing(snapshot, at(16).getTime() - hour);
  expect(over.lock.lockedDomains(over.now)).toEqual(['x.com', 'twitter.com']);
});

it('comes back from storage as it went in', async () => {
  await snapshotItem.set(kept(open));
  expect(await snapshotItem.get()).toEqual(kept(open));
});

it.each([
  ['nothing was ever stored', undefined],
  ['an older build stored something else', { readAt: 1, lock: { isOn: true } }],
  ['a block lost its sites', { readAt: 1, lock: { ...kept().lock, blocks: [{ id: 'x' }] } }],
])('has no lock when %s', async (_, stored) => {
  if (stored) await fake.chrome.storage.local.set({ lock: stored });
  expect(await snapshotItem.get()).toBeNull();
});
