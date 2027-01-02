/** How long the API may take to answer before it counts as not having answered. */
export const PATIENCE = 15_000;

/**
 * `fetch`, which waits for ever by itself. A phone that was in a pocket can
 * leave a request on its way for good, and a page that keeps asking only asks
 * again once that one has ended.
 */
export const patientFetch: typeof fetch = (input, init) => {
  const limit = AbortSignal.timeout(PATIENCE);
  const caller = init?.signal ?? (input instanceof Request ? input.signal : undefined);
  // Safari can join two signals since 17.4. Before that, the limit is the one that matters.
  const signal = caller && AbortSignal.any ? AbortSignal.any([caller, limit]) : limit;
  return fetch(input, { ...init, signal });
};
