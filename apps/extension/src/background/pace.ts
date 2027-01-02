import type { LockEntity } from '@dopaminita/frontend-consumer/lock';

/** Fires again and again: what changed on the phone or on the web is heard of within a minute. */
const TICK = 'tick';
/** Fires when something that is open has to be shut. */
const TURN = 'turn';

const QUIET = 1;
/** The shortest Chrome allows, while a guardian may answer. */
const WAITING = 0.5;

/** When to look at the lock again. Alarms outlive the worker, and wake it. */
export async function pace(lock: LockEntity | null, now: Date): Promise<void> {
  const period = lock?.request?.isWaiting ? WAITING : QUIET;
  const tick = await chrome.alarms.get(TICK);
  if (tick?.periodInMinutes !== period) {
    await chrome.alarms.create(TICK, { periodInMinutes: period });
  }

  const change = lock?.nextChange(now);
  if (!lock || !change) {
    await chrome.alarms.clear(TURN);
    return;
  }
  const when = Number(change) - lock.clockLag;
  const turn = await chrome.alarms.get(TURN);
  // Setting it again when it is about to fire would put it off: Chrome waits half a minute at least.
  if (turn?.scheduledTime !== when) await chrome.alarms.create(TURN, { when });
}

const MINUTE = 60_000;

/** What the toolbar button says: a PIN is there, or how many minutes are left. */
export function badgeOf(lock: LockEntity, now: Date): string {
  if (lock.request?.pins(now).length) return 'PIN';
  const ends = lock.openBlocks(now).map(({ openUntil }) => Number(openUntil));
  return ends.length ? `${Math.ceil((Math.min(...ends) - Number(now)) / MINUTE)}m` : '';
}

export async function showBadge(lock: LockEntity | null, now: Date): Promise<void> {
  await chrome.action.setBadgeText({ text: lock ? badgeOf(lock, now) : '' });
}
