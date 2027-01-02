import { useEffect, useRef } from 'react';
import { lockChanged } from '@/features/locks/lib/worker';

/** Goes to the site that was refused, once Chrome lets it through. */
export async function goIn(address: URL): Promise<void> {
  await lockChanged();
  window.location.replace(address);
}

/**
 * Goes in by itself when the site wakes up before the reader's eyes, wherever
 * the PIN was typed. Syncs with: the tab's address. Somebody who comes back to
 * this page later finds a button: a tab does not go places on its own.
 */
export function useGoIn(address: URL | null, isAsleep: boolean, isAwake: boolean): void {
  const wasAsleep = useRef(false);

  useEffect(() => {
    if (isAsleep) wasAsleep.current = true;
    if (!address || !isAwake || !wasAsleep.current) return;
    wasAsleep.current = false;
    if (document.visibilityState === 'visible') void goIn(address);
  }, [address, isAsleep, isAwake]);
}
