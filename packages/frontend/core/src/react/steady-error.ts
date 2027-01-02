'use client';

import { hashKey, type QueryKey } from '@tanstack/react-query';
import { useState } from 'react';

/**
 * A read whose first try failed, which keeps saying so until there is an
 * answer. By itself it forgets the error each time it asks again, and a screen
 * that keeps asking shows the error and takes it away by turns.
 */
export function useSteadyError<TResult extends { data: unknown; error: unknown; isError: boolean }>(
  query: TResult,
  queryKey: QueryKey,
): TResult {
  const key = hashKey(queryKey);
  const [kept, keep] = useState<{ key: string; error: unknown } | null>(null);

  const last = kept?.key === key ? kept.error : null;
  const error = query.data === undefined ? (query.error ?? last) : null;
  if (error !== last || (kept && kept.key !== key)) keep(error ? { key, error } : null);

  if (!error || query.isError) return query;
  return {
    ...query,
    error,
    status: 'error',
    isError: true,
    isPending: false,
    isLoading: false,
  };
}
