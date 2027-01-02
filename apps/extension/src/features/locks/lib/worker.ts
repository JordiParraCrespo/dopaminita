import { send } from '@/runtime/messaging';

/** Has the service worker look at the lock again. Done once Chrome blocks what it has to. */
export async function lockChanged(): Promise<void> {
  try {
    await send('lock/changed');
  } catch {
    // It looks by itself within a minute.
  }
}

/**
 * The options of everything a page changes. What failed may have reached the
 * server all the same, with only the answer lost: the worker looks then too, but
 * the page does not wait for it to say so.
 */
export const tellWorker = {
  onSuccess: lockChanged,
  onError: () => void lockChanged(),
};
