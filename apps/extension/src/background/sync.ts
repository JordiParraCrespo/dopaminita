import type { LockResponseDto } from '@dopaminita/api-client';
import { type Snapshot, snapshotItem } from '@/runtime/items';
import { standing } from '@/runtime/snapshot';
import { hasLeft, readLock } from './api';
import { forgetDevice, report } from './device';
import { pace, showBadge } from './pace';
import { shut } from './rules';
import { settle } from './settle';
import { sweep } from './sweep';
import { tell } from './tell';

/**
 * The account behind the lock that is kept was deleted. Nobody can sign in to
 * it again and no guardian is left to ask, so what it shut would stay shut.
 */
async function isOrphan(kept: Snapshot, read: LockResponseDto | null): Promise<boolean> {
  const { ownerId } = kept.lock;
  return read?.ownerId !== ownerId && (await hasLeft(ownerId));
}

/** Asks for the lock and makes this Chrome agree with it. */
async function look(): Promise<void> {
  const kept = await snapshotItem.get();
  const read = await readLock();
  const before = kept && (await isOrphan(kept, read)) ? null : kept;
  const deviceNow = Date.now();
  const snapshot = settle(before, read, deviceNow);
  if (snapshot !== kept) await snapshotItem.set(snapshot);

  const { lock, now } = snapshot
    ? standing(snapshot, deviceNow)
    : { lock: null, now: new Date(deviceNow) };
  // The alarm first: whatever fails below is tried again.
  await pace(lock, now);

  const asleep = lock?.lockedDomains(now) ?? [];
  await shut(asleep);
  await sweep(asleep);
  await Promise.allSettled([
    showBadge(lock, now),
    lock && tell(lock, now),
    lock && read?.ownerId === lock.ownerId && report(lock.ownerId, deviceNow),
    kept && !lock && forgetDevice(),
  ]);
}

let line: Promise<void> = Promise.resolve();

/**
 * One look at a time, each starting after the one before it ended: whoever
 * changed the lock and then asks for this knows that what they changed is in
 * place when it is done.
 */
export function sync(): Promise<void> {
  line = line.then(look, look);
  return line;
}
