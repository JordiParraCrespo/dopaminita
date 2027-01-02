'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppError } from '../modules/core/errors';
import { useDopaminitaApp } from './context';
import { authKeys } from './query-keys';

/** What the API answers to a request that needs somebody signed in, and has nobody. */
const NOBODY_SIGNED_IN = 'AUTH_001';

/**
 * Should the API and the session lookup ever disagree, a page that is wrong
 * about it once a minute beats one that reloads itself in circles.
 */
const ASK_AGAIN_AFTER_MS = 60_000;

/**
 * Asks for the session again once the API says that it is over: it was ended
 * in another tab, from another device or with the account. Whoever gates on
 * `useSessionRestore` then shows the way in, instead of a page whose every
 * request fails. Syncs with: the failures of this client's queries and
 * mutations.
 */
export function useSessionEnd(): void {
  const app = useDopaminitaApp();
  const queryClient = useQueryClient();

  useEffect(() => {
    let askedAt = Number.NEGATIVE_INFINITY;

    const onFailure = (error: unknown) => {
      if (!(error instanceof AppError) || error.code !== NOBODY_SIGNED_IN) return;
      if (!app.auth.store.getState().isAuthenticated) return;
      if (Date.now() - askedAt < ASK_AGAIN_AFTER_MS) return;
      askedAt = Date.now();
      // Reset, not invalidated: the gate has to hold until the answer is in.
      void queryClient.resetQueries({ queryKey: authKeys.session() });
    };

    const stopQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') onFailure(event.action.error);
    });
    const stopMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') onFailure(event.action.error);
    });
    return () => {
      stopQueries();
      stopMutations();
    };
  }, [app, queryClient]);
}
