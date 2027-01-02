import type { KeyedHashPort } from '../../locks/infrastructure/keyed-hash.port';

const PURPOSE = 'guardian-hand-off';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Time enough to add the page to the Home Screen days after opening it. */
const GOOD_FOR_DAYS = 30;

/**
 * What a guardian's app on the Home Screen sets itself up with. It is the same
 * all day: it is in the manifest's address, the page asks for that every few
 * seconds, and a browser fetches the manifest again whenever it changes.
 */
export function signHandOff(hashes: KeyedHashPort, guardianId: string, now: Date): string {
  const today = Math.floor(now.getTime() / DAY_MS);
  return hashes.sign(PURPOSE, guardianId, new Date((today + GOOD_FOR_DAYS) * DAY_MS));
}

/** Whether `code` was made for this guardian and is still good. */
export function isHandOffFor(
  hashes: KeyedHashPort,
  { guardianId, code, now }: { guardianId: string; code: string; now: Date },
): boolean {
  return hashes.verify(PURPOSE, code, now) === guardianId;
}
