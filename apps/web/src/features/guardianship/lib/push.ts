import type { PushSubscriptionInput } from '@dopaminita/shared/schemas/guardian';

/**
 * What stands between this browser and a notification.
 *
 * - `install`: an iPhone gives them only to pages on its Home Screen.
 * - `unsupported`: it has no such thing, as in a private window, inside another
 *   app, or on the Home Screen of an iPhone from before iOS 16.4.
 * - `blocked`: the reader said no to the browser, and only they can undo it.
 * - `blockedOnIos`: the same, where there is no browser around the page to undo it in.
 */
export type PushReadiness = 'ready' | 'blocked' | 'blockedOnIos' | 'install' | 'unsupported';

/** An iPad calls itself a Mac; no Mac has more than one touch point. */
export function isIos({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>) {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/** Opened from the Home Screen, with no browser around it. */
const isInstalled = (scope: Window) => scope.matchMedia('(display-mode: standalone)').matches;

/**
 * Whether another app shows this page inside of itself, as many do with a link
 * in a message. There are no notifications in there and no Home Screen to add
 * it to, and the key would never leave that app. Every browser of an iPhone
 * names Safari, and such a view does not. On Android it says `wv`.
 */
export function isInsideAnApp(scope: Window = window): boolean {
  const { userAgent } = scope.navigator;
  if (/; wv\)/.test(userAgent)) return true;
  return isIos(scope.navigator) && !/Safari\//.test(userAgent) && !isInstalled(scope);
}

export function pushReadiness(scope: Window & typeof globalThis = window): PushReadiness {
  const canPush =
    'serviceWorker' in scope.navigator && 'PushManager' in scope && 'Notification' in scope;
  const ios = isIos(scope.navigator);
  if (!canPush) {
    return ios && !isInstalled(scope) && !isInsideAnApp(scope) ? 'install' : 'unsupported';
  }
  if (scope.Notification.permission !== 'denied') return 'ready';
  return ios ? 'blockedOnIos' : 'blocked';
}

/** The server's public key, in the bytes `PushManager.subscribe` takes. */
export function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const text = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  return Uint8Array.from(text, (letter) => letter.charCodeAt(0));
}

const WORKER = { url: '/guardian-sw.js', scope: '/g/' };

/**
 * Asks the browser for notifications. Null when the reader said no. A browser
 * signed up with another server key is signed up again: it would get nothing.
 */
export async function subscribeToPush(serverKey: string): Promise<PushSubscriptionInput | null> {
  if ((await Notification.requestPermission()) !== 'granted') return null;
  const registration = await navigator.serviceWorker.register(WORKER.url, { scope: WORKER.scope });
  await ready(registration);

  const applicationServerKey = keyBytes(serverKey);
  const subscribe = () =>
    registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  const subscription = await subscribe().catch(async (error: unknown) => {
    const stale = await registration.pushManager.getSubscription();
    if (!stale) throw error;
    await stale.unsubscribe();
    return subscribe();
  });

  const { endpoint, keys } = subscription.toJSON();
  return { endpoint: endpoint ?? '', keys: { p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? '' } };
}

/** `navigator.serviceWorker.ready` waits for a worker that controls this page, which a narrower scope may never do. */
function ready(registration: ServiceWorkerRegistration): Promise<void> {
  const worker = registration.installing ?? registration.waiting;
  if (registration.active || !worker) return Promise.resolve();
  return new Promise((resolve, reject) => {
    worker.addEventListener('statechange', () => {
      if (worker.state === 'activated') resolve();
      if (worker.state === 'redundant') reject(new Error('The worker did not install'));
    });
  });
}
