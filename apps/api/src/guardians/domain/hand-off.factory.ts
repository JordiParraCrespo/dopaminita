const DAY_MS = 24 * 60 * 60 * 1000;

/** Time enough to add the page to the Home Screen days after opening it. */
const GOOD_FOR_DAYS = 30;

/** What the code is signed for that lets the copy of a page on a Home Screen in. */
export const HAND_OFF = 'guardian-hand-off';

/**
 * Until when a code made now is good. It is the same moment all day, and with
 * it the code: it is in the manifest's address, the page asks for that every
 * few seconds, and a browser fetches a manifest again whenever it changes.
 */
export function handOffUntil(now: Date): Date {
  return new Date((Math.floor(now.getTime() / DAY_MS) + GOOD_FOR_DAYS) * DAY_MS);
}
