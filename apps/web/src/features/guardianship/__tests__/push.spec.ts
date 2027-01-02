import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isInsideAnApp,
  isIos,
  keyBytes,
  pushReadiness,
  subscribeToPush,
} from '@/features/guardianship/lib/push';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15';
// What an app on an iPhone that shows a page says, and a page on the Home Screen too.
const VIEW =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const ANDROID = (view: string) =>
  `Mozilla/5.0 (Linux; Android 16; Pixel 9${view}) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/141.0.0.0 Mobile Safari/537.36`;

const browser = (
  userAgent: string,
  { canPush = true, isInstalled = false, permission = 'default', maxTouchPoints = 0 } = {},
) =>
  ({
    navigator: { userAgent, maxTouchPoints, ...(canPush ? { serviceWorker: {} } : {}) },
    ...(canPush ? { PushManager: class {}, Notification: { permission } } : {}),
    matchMedia: () => ({ matches: isInstalled }),
  }) as unknown as Window & typeof globalThis;

describe('pushReadiness', () => {
  it.each([
    ['a browser that can', browser(MAC), 'ready'],
    ['a page on the Home Screen', browser(IPHONE, { isInstalled: true }), 'ready'],
    ['one that was told no', browser(MAC, { permission: 'denied' }), 'blocked'],
    ['a Home Screen told no', browser(IPHONE, { permission: 'denied' }), 'blockedOnIos'],
    ['Safari on an iPhone', browser(IPHONE, { canPush: false }), 'install'],
    ['an iPad', browser(MAC, { canPush: false, maxTouchPoints: 5 }), 'install'],
    [
      'the Home Screen of an old iPhone',
      browser(IPHONE, { canPush: false, isInstalled: true }),
      'unsupported',
    ],
    ['a private window on a Mac', browser(MAC, { canPush: false }), 'unsupported'],
    ['another app on an iPhone', browser(VIEW, { canPush: false }), 'unsupported'],
  ])('knows what %s needs', (_, scope, readiness) => {
    expect(pushReadiness(scope)).toBe(readiness);
  });

  it('does not take a Mac for an iPad', () => {
    expect(isIos({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false);
  });
});

describe('isInsideAnApp', () => {
  it.each([
    ['an app on an iPhone', browser(VIEW), true],
    ['one that says its name', browser(`${VIEW} Instagram 390.0.0.28.85`), true],
    ['an app on Android', browser(ANDROID('; wv')), true],
    ['Safari on an iPhone', browser(IPHONE), false],
    ['Chrome on an iPhone', browser(`${VIEW} CriOS/141.0.7390.41 Safari/604.1`), false],
    ['the Home Screen of an iPhone', browser(VIEW, { isInstalled: true }), false],
    ['Chrome on Android', browser(ANDROID('')), false],
    ['a Mac', browser(MAC), false],
  ])('tells %s', (_, scope, isInside) => {
    expect(isInsideAnApp(scope)).toBe(isInside);
  });
});

it('reads the key in the alphabet of addresses, with no padding', () => {
  expect([...keyBytes('-_8')]).toEqual([251, 255]);
  expect([...keyBytes('AQID')]).toEqual([1, 2, 3]);
});

describe('subscribeToPush', () => {
  afterEach(() => vi.unstubAllGlobals());

  const subscription = {
    toJSON: () => ({ endpoint: 'https://push.example/1', keys: { p256dh: 'p', auth: 'a' } }),
  };
  function stub({
    permission = 'granted',
    worker = { active: {} } as Record<string, unknown>,
    subscribe = vi.fn(async () => subscription) as ReturnType<typeof vi.fn>,
    stale = null as { unsubscribe: () => Promise<boolean> } | null,
  } = {}) {
    const register = vi.fn(async () => ({
      ...worker,
      pushManager: { subscribe, getSubscription: async () => stale },
    }));
    vi.stubGlobal('Notification', { requestPermission: async () => permission });
    vi.stubGlobal('navigator', { serviceWorker: { register } });
    return { register, subscribe };
  }

  it('signs this browser up, for the guardians’ pages alone', async () => {
    const { register, subscribe } = stub();

    await expect(subscribeToPush('AQID')).resolves.toEqual({
      endpoint: 'https://push.example/1',
      keys: { p256dh: 'p', auth: 'a' },
    });
    expect(register).toHaveBeenCalledWith('/guardian-sw.js', { scope: '/g/' });
    expect(subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: new Uint8Array([1, 2, 3]),
    });
  });

  it('installs nothing for a reader who says no', async () => {
    const { register } = stub({ permission: 'denied' });
    await expect(subscribeToPush('AQID')).resolves.toBeNull();
    expect(register).not.toHaveBeenCalled();
  });

  it('signs up again when the browser still holds another server’s key', async () => {
    const unsubscribe = vi.fn(async () => true);
    const subscribe = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('another key', 'InvalidStateError'))
      .mockResolvedValueOnce(subscription);
    stub({ subscribe, stale: { unsubscribe } });

    await expect(subscribeToPush('AQID')).resolves.toMatchObject({
      endpoint: 'https://push.example/1',
    });
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it('passes on a failure that is not about the key', async () => {
    const offline = new DOMException('no push service', 'AbortError');
    stub({ subscribe: vi.fn(async () => Promise.reject(offline)) });
    await expect(subscribeToPush('AQID')).rejects.toBe(offline);
  });

  it.each([
    ['activated', true],
    ['redundant', false],
  ])('waits for a new worker until it is %s', async (state, works) => {
    const installing = Object.assign(new EventTarget(), { state: 'installing' });
    const { subscribe } = stub({ worker: { installing } });
    const result = subscribeToPush('AQID').then(
      () => true,
      () => false,
    );
    await vi.waitFor(() => expect(navigator.serviceWorker.register).toHaveBeenCalled());
    await Promise.resolve();
    expect(subscribe).not.toHaveBeenCalled();

    installing.state = state;
    installing.dispatchEvent(new Event('statechange'));
    await expect(result).resolves.toBe(works);
  });
});
