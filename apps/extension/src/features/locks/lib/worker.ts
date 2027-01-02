import { send } from '@/runtime/messaging';

/** Has the service worker look at the lock again. Done once Chrome blocks what it has to. */
export async function lockChanged(): Promise<void> {
  try {
    await send('lock/changed');
  } catch {
    // It looks by itself within a minute.
  }
}
