import type { LockResponseDto } from '@dopaminita/api-client';
import type { Snapshot } from '@/runtime/items';
import { standing } from '@/runtime/snapshot';

/**
 * The lock this Chrome keeps, given what the server just said.
 *
 * Silence changes nothing: signing out, or a server that is down, would
 * otherwise be the way around the guardians. Nor does another account's lock
 * while the guardians of the first one hold its keys, or a second account with
 * nothing blocked would open everything.
 */
export function settle(
  before: Snapshot | null,
  read: LockResponseDto | null,
  deviceNow: number,
): Snapshot | null {
  if (!read) return before;
  if (before && before.lock.ownerId !== read.ownerId) {
    const { lock, now } = standing(before, deviceNow);
    if (!lock.isLoose(now)) return before;
  }
  return { readAt: deviceNow, lock: read };
}
