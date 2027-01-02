import { lazyRouteComponent } from '@tanstack/react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAgain, reloadOnStaleBuild } from './stale-build-reload';

const THE_PAGE = 'https://app.test/settings';

const answers =
  (status = 200) =>
  async () =>
    new Response(null, { status });

const noNetwork = async () => {
  throw new TypeError('Failed to fetch');
};

/** Only the page's own patience ends it. */
const silence: typeof fetch = (_page, init) =>
  new Promise((_, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
  });

/**
 * A stale hashed chunk reloads the page once, then falls through to the
 * screen's own error state; a storage that refuses the stamp never reloads,
 * since a chunk that is really gone would otherwise reload the page for ever;
 * and the failure is never swallowed, since an import that resolved to nothing
 * crashed the router before the reload landed.
 */
function fakeWindow({ storageRefused = false, server = answers() as typeof fetch } = {}) {
  const target = new EventTarget();
  const stored = new Map<string, string>();
  const reload = vi.fn();
  const refuse = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  const win = {
    addEventListener: target.addEventListener.bind(target),
    sessionStorage: storageRefused
      ? { getItem: refuse, setItem: refuse }
      : {
          getItem: (key: string) => stored.get(key) ?? null,
          setItem: (key: string, value: string) => void stored.set(key, value),
        },
    location: { href: THE_PAGE, reload },
  };
  vi.stubGlobal('window', win);
  vi.stubGlobal('sessionStorage', win.sessionStorage);
  const ask = vi.fn(server);
  vi.stubGlobal('fetch', ask);
  const fail = (
    payload = new TypeError(
      'Failed to fetch dynamically imported module: https://app.test/assets/settings-BAiNbrnn.js',
    ),
  ) => {
    const event = Object.assign(new Event('vite:preloadError', { cancelable: true }), { payload });
    target.dispatchEvent(event);
    if (!event.defaultPrevented) return payload;
  };
  /**
   * A route's lazy `import()` as a Vite build compiles it: on a failure the
   * helper fires `vite:preloadError` and rethrows only when nobody cancelled
   * the event; a cancelled one resolves the import to `undefined`.
   */
  const importStaleChunk = async (): Promise<{ component: () => null } | undefined> => {
    const failure = fail();
    if (failure) throw failure;
    return undefined;
  };
  return { reload, ask, fail, importStaleChunk };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('reloadOnStaleBuild', () => {
  it('reloads on a chunk that failed to load', async () => {
    const { reload, fail } = fakeWindow();
    reloadOnStaleBuild();
    fail();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('leaves whoever is going elsewhere the time to go', async () => {
    // Safari drops what is on its way when the page is left, and a reload at
    // that moment brought people back to the page they had left.
    const { reload, ask, fail } = fakeWindow();
    reloadOnStaleBuild();
    fail();
    await vi.advanceTimersByTimeAsync(900);
    expect(ask).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it.each([
    ['there is no network', noNetwork],
    ['the server is down', answers(502)],
    ['nobody answers', silence],
  ])('keeps the app that is there when %s', async (_why, server) => {
    const { reload, ask, fail } = fakeWindow({ server });
    reloadOnStaleBuild();
    fail();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(ask).toHaveBeenCalledOnce();
    expect(reload).not.toHaveBeenCalled();
  });

  it('lets the import reject with the loader error while the reload is on its way', async () => {
    // Cancelling the event made the import resolve to nothing, and the router
    // threw "Cannot read properties of undefined (reading 'component')" before
    // the page went.
    const { reload, importStaleChunk } = fakeWindow();
    reloadOnStaleBuild();
    await expect(importStaleChunk()).rejects.toThrow(/Failed to fetch dynamically imported module/);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('takes the place of the reload of the router, which waits for nothing', async () => {
    const { reload, importStaleChunk } = fakeWindow({ server: noNetwork });
    reloadOnStaleBuild();
    const Page = lazyRouteComponent(
      importStaleChunk as () => Promise<{ component: () => null }>,
      'component',
    );
    await Page.preload?.();
    expect(Page).toThrow(/Failed to fetch dynamically imported module/);
    expect(reload).not.toHaveBeenCalled();
  });

  it('lets a second failure right after a reload through, instead of looping', async () => {
    const { reload, fail } = fakeWindow();
    reloadOnStaleBuild();
    fail();
    await vi.advanceTimersByTimeAsync(2_000);
    fail();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('never reloads when storage refuses the guard, which would loop on a chunk every load asks for', async () => {
    const { reload, fail } = fakeWindow({ storageRefused: true });
    reloadOnStaleBuild();
    fail();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(reload).not.toHaveBeenCalled();
  });

  it('restarts the quiet window on every failure, so a burst reloads once', async () => {
    const { reload, fail } = fakeWindow();
    reloadOnStaleBuild();
    fail();
    await vi.advanceTimersByTimeAsync(8_000);
    fail();
    await vi.advanceTimersByTimeAsync(8_000);
    fail();
    await vi.advanceTimersByTimeAsync(2_000);
    expect(reload).toHaveBeenCalledOnce();
  });

  it('reloads again once the guard has passed', async () => {
    const { reload, fail } = fakeWindow();
    reloadOnStaleBuild();
    fail();
    await vi.advanceTimersByTimeAsync(60_000);
    fail();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(reload).toHaveBeenCalledTimes(2);
  });
});

describe('loadAgain', () => {
  it('asks for the page that is open, never for a copy the browser kept', async () => {
    const { reload, ask } = fakeWindow();
    await loadAgain();
    expect(ask).toHaveBeenCalledWith(THE_PAGE, expect.objectContaining({ cache: 'no-store' }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it.each([
    ['there is no network', noNetwork],
    ['the server is down', answers(502)],
    ['nobody answers', silence],
  ])('tells its caller when %s', async (_why, server) => {
    const { reload } = fakeWindow({ server });
    const told = expect(loadAgain()).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(10_000);
    await told;
    expect(reload).not.toHaveBeenCalled();
  });
});
