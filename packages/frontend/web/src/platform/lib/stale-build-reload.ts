/**
 * When a chunk last failed to load, reload or not: this tab only, and gone
 * with it.
 */
const FAILED_AT_KEY = 'dopaminita:stale-build-reload';

/** Where TanStack Router notes that it reloaded for a failure, by its message. */
const ROUTER_RELOADED_KEY = 'tanstack_router_reload:';

/** A failure this soon after the last one is not a stale build: leave it to the screen. */
const RELOAD_GUARD_MS = 10_000;

/** By then, whoever was leaving is gone. */
const LEAVING_MS = 1_000;

const ANSWER_MS = 10_000;

/**
 * Loads the page again once the server answers, and rejects when it does not.
 * Without asking first, a phone in a tunnel would get the browser's own error
 * page in the place of an app that still has most of its screens.
 */
export async function loadAgain(): Promise<void> {
  // `AbortSignal.timeout` is missing from the Safari of an old iPhone.
  const patience = new AbortController();
  setTimeout(() => patience.abort(), ANSWER_MS);
  const page = await fetch(window.location.href, { cache: 'no-store', signal: patience.signal });
  if (!page.ok) throw new Error(`The server answered ${page.status}`);
  window.location.reload();
}

/**
 * Reload the page when a lazily loaded chunk fails to load because a deploy
 * replaced it. Every chunk name is a content hash, so a tab opened before a
 * release asks for files the release removed: the import fails and the error
 * lands in the nearest boundary.
 * The reload fetches the current `index.html` and its chunk names.
 *
 * It waits a moment, because Safari drops what is on its way as soon as
 * somebody leaves the page, and the page hears of it as a failure: loaded again
 * at once, it would take the place of where they were going. The router has a
 * reload of its own that waits for nothing, so it is told that it was done.
 *
 * Vite fires `vite:preloadError` for every failed dynamic import in a build.
 * Every failure is stamped, and only one with ten quiet seconds before it
 * reloads: a chunk that still fails right after a reload is really
 * unreachable, and a burst of failures is one stale build, so neither
 * reloads again; those failures go on to the screen's own error state. So
 * does every failure in a tab whose storage refuses the stamp.
 *
 * The event is never cancelled. Vite's import helper turns a cancelled
 * failure into an import that *resolves* to `undefined`, and the reload is
 * not instant: in that gap the router read its lazy route's `component` off
 * the missing module and threw "Cannot read properties of undefined (reading
 * 'component')", which hides the real cause. Left alone, the import rejects
 * with the loader's own error until the page goes.
 */
export function reloadOnStaleBuild(): void {
  window.addEventListener('vite:preloadError', ({ payload }) => {
    const now = Date.now();
    let last: number;
    try {
      last = Number(window.sessionStorage.getItem(FAILED_AT_KEY)) || 0;
      window.sessionStorage.setItem(FAILED_AT_KEY, String(now));
      window.sessionStorage.setItem(`${ROUTER_RELOADED_KEY}${payload.message}`, '1');
    } catch {
      // Storage refused: a reload nothing records could not tell the next
      // failure from this one, and a chunk every load asks for (a locale
      // catalog) would reload for ever. Leave it to the screen.
      return;
    }
    if (now - last < RELOAD_GUARD_MS) return;
    setTimeout(() => void loadAgain().catch(() => {}), LEAVING_MS);
  });
}
