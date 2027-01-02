import { snapshotItem } from '@/runtime/items';
import { standing } from '@/runtime/snapshot';
import { readLock } from './api';
import { report } from './device';
import { pace, showBadge } from './pace';
import { shut } from './rules';
import { settle } from './settle';
import { sweep } from './sweep';
import { tell } from './tell';

/** Asks for the lock and makes this Chrome agree with it. */
async function look(): Promise<void> {
  const before = await snapshotItem.get();
  const read = await readLock();
  const deviceNow = Date.now();
  const snapshot = settle(before, read, deviceNow);
  if (snapshot && snapshot !== before) await snapshotItem.set(snapshot);

  const { lock, now } = snapshot
    ? standing(snapshot, deviceNow)
    : { lock: null, now: new Date(deviceNow) };
  // The alarm first: whatever fails below is tried again.
  await pace(lock, now);
  if (!lock) return;

  const asleep = lock.lockedDomains(now);
  await shut(asleep);
  await sweep(asleep);
  await Promise.allSettled([
    showBadge(lock, now),
    tell(lock, now),
    read?.ownerId === lock.ownerId ? report(lock.ownerId, deviceNow) : undefined,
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
