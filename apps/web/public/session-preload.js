// Starts the session lookup before the app bundle has even been fetched.
//
// Nothing renders until `useSessionRestore` resolves, and that request used to
// begin only after the bundle had downloaded, parsed and mounted React — one
// round trip stacked on the end of everything else. Kicking it off here, from a
// render-blocking script in <head>, overlaps it with bundle parse instead;
// `consumeSessionPreload` in @dopaminita/auth picks up the promise.
//
// A file rather than an inline block for the same reason as theme-init.js: the
// app is served under `script-src 'self'` (apps/web/nginx.conf), with no
// inline-script exception.
//
// Resolving to `undefined` means "no usable answer" — the app then asks the
// auth client normally, so the worst case is one wasted request, never a
// reader wrongly treated as signed out.
//
// Where a request cannot be given an end (Safari before 16), it is not made: one
// that hangs would hold the app for ever.
if ('timeout' in AbortSignal) {
  window.__DOPAMINITA_SESSION_PRELOAD__ = fetch('/api/auth/get-session', {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  })
    .then((response) => (response.ok ? response.json() : undefined))
    .catch(() => undefined);
}
