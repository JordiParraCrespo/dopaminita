'use client';

import { focusManager, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

/** Enough for an iPhone to have its network back. */
export const A_MOMENT = 500;

/**
 * Asks for everything on the page again when somebody comes back to it, a
 * moment late. What Safari on an iPhone sends the instant a page is in front
 * again can hang for half a minute, and so can what was on its way when the
 * page went. That one is dropped, because a query waits for it before it asks
 * again. Syncs with: whether the page can be seen.
 */
export function useRefetchOnReturn(queryClient: QueryClient): void {
  useEffect(() => {
    focusManager.setEventListener((hasChanged) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const onChange = () => {
        clearTimeout(timer);
        if (document.visibilityState === 'hidden') return hasChanged();
        timer = setTimeout(() => {
          void queryClient.refetchQueries({ type: 'active', stale: true });
          hasChanged();
        }, A_MOMENT);
      };
      document.addEventListener('visibilitychange', onChange);
      return () => {
        clearTimeout(timer);
        document.removeEventListener('visibilitychange', onChange);
      };
    });
  }, [queryClient]);
}
