import { type LockEntity, toLock } from '@dopaminita/frontend-consumer/lock';
import type { Snapshot } from './items';

/** The stored lock, and the time it has to be read at: the server's, whatever this computer says. */
export function standing(
  { lock: stored, readAt }: Snapshot,
  deviceNow = Date.now(),
): { lock: LockEntity; now: Date } {
  const lock = toLock(stored, readAt);
  return { lock, now: new Date(deviceNow + lock.clockLag) };
}
