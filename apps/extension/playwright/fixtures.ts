import path from 'node:path';
import type { LockResponseDto, RequestDto } from '@dopaminita/api-client';
import {
  type BrowserContext,
  test as base,
  chromium,
  expect,
  type Page,
  type Route,
  type Worker,
} from '@playwright/test';

/** Where the built, unpacked extension is. */
const DIST = path.resolve(import.meta.dirname, '../dist');
/** The API origin the default build is given (`EXTENSION_PUBLIC_API_URL`). */
export const API = 'http://localhost:3001';

export const USER = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'ada@dopaminita.example',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'user',
  emailVerified: true,
};
export const PASSWORD = 'correct horse battery staple';
export const TOTP = '123456';
export const PIN = '4711';

const MINUTE = 60_000;
const ahead = (ms: number) => new Date(Date.now() + ms).toISOString();

/**
 * The API, played by the test: one account, a session that signing in and out
 * really changes, and a lock with X and News behind it and Mum holding the
 * key. The routes and shapes are the real ones, so what the extension runs
 * against it is unchanged.
 */
export interface FakeApi {
  signedIn: boolean;
  twoFactor: boolean;
  isDown: boolean;
  /** When the account was deleted; null while it is there. */
  leftAt: string | null;
  lock: LockResponseDto;
  /** What changed something, as `POST /requests`. */
  calls: string[];
}

const block = (id: string, name: string, domains: string[]): LockResponseDto['blocks'][number] => ({
  id,
  name,
  service: id === 'x' ? 'x' : 'custom',
  domains,
  onPhone: false,
  openUntil: null,
  openRequestId: null,
});

const lock = (): LockResponseDto => ({
  ownerId: USER.id,
  now: ahead(0),
  lock: { isOn: true, lockedAt: ahead(-60 * MINUTE), changesUntil: null },
  blocks: [block('x', 'X', ['x.com', 'twitter.com']), block('news', 'News', ['news.example'])],
  guardians: [
    {
      id: 'mum',
      name: 'Mum',
      character: 'bruna',
      joinedAt: ahead(-60 * MINUTE),
      inviteExpiresAt: null,
      reach: 'push',
      browsers: [],
    },
  ],
  request: null,
  devices: [],
});

export const waiting = (change: Partial<RequestDto> = {}): RequestDto => ({
  id: 'request',
  kind: 'open',
  status: 'waiting',
  blocks: [{ id: 'x', name: 'X', service: 'x' }],
  minutes: 15,
  reason: '',
  source: 'chrome',
  createdAt: ahead(0),
  answers: [],
  aloneAt: ahead(24 * 60 * MINUTE),
  nextNudgeAt: ahead(10 * MINUTE),
  openedAt: null,
  openedBy: null,
  openUntil: null,
  ...change,
});

/** What Mum does on her phone. */
export const saysYes = (): RequestDto['answers'] => [
  {
    guardianId: 'mum',
    answer: 'yes',
    message: '',
    answeredAt: ahead(0),
    pinUntil: ahead(10 * MINUTE),
  },
];

/** What a PIN that is right does to X. */
export function openX(api: FakeApi, ms: number) {
  api.lock.blocks[0] = { ...api.lock.blocks[0], openUntil: ahead(ms), openRequestId: 'request' };
  api.lock.request = waiting({ status: 'opened', openedBy: 'pin', openUntil: ahead(ms) });
}

const session = () => ({
  session: { id: 's1', userId: USER.id, expiresAt: '2099-01-01T00:00:00.000Z' },
  user: { ...USER, name: 'Ada Lovelace' },
});

async function serve(context: BrowserContext, api: FakeApi) {
  const json = (route: Route, body: unknown, status = 200) => route.fulfill({ status, json: body });
  const problem = (route: Route, status: number, code: string, more = {}) =>
    json(route, { title: code, status, code, ...more }, status);

  /** By what is asked, as `GET /lock`. Ids are left out. */
  const answers: Record<string, (route: Route, body: Record<string, unknown>) => Promise<void>> = {
    'GET /lock': (route) => json(route, { ...api.lock, now: ahead(0) }),
    'POST /requests': (route, { blockIds }) => {
      api.lock.request = waiting({
        blocks: api.lock.blocks.filter(({ id }) => (blockIds as string[]).includes(id)),
      });
      return json(route, { id: 'request' }, 201);
    },
    'POST /requests/open': (route, { pin }) => {
      if (pin !== PIN) return problem(route, 403, 'REQUEST_004', { attemptsLeft: 4 });
      openX(api, 15 * MINUTE);
      return route.fulfill({ status: 204 });
    },
    'POST /requests/close': (route) => {
      openX(api, -1);
      return route.fulfill({ status: 204 });
    },
    'POST /devices': (route) => json(route, { id: 'device', goodbyeToken: 'token' }, 201),
    'POST /devices/check-in': (route) => route.fulfill({ status: 204 }),
    'GET /profile': (route) =>
      json(route, {
        ...USER,
        twoFactorEnabled: api.twoFactor,
        hasPassword: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      }),
  };

  // Every site there is, without asking any of them.
  await context.route(/^https?:\/\/(?!localhost)/, (route) => {
    const { host } = new URL(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: `<h1>This is ${host}</h1>` });
  });
  await context.route(`${API}/api/v1/**`, (route) => {
    const request = route.request();
    const [resource, , action] = new URL(request.url()).pathname.replace('/api/v1/', '').split('/');
    const call = `${request.method()} /${action ? `${resource}/${action}` : resource}`;
    if (api.isDown) return route.abort();
    if (resource === 'farewells') return json(route, { leftAt: api.leftAt });
    if (!api.signedIn) return problem(route, 401, 'AUTH_001');
    if (request.method() !== 'GET') api.calls.push(call);
    return answers[call]?.(route, request.postDataJSON() ?? {}) ?? problem(route, 404, 'GEN_404');
  });
  await context.route(`${API}/api/auth/get-session`, (route) =>
    api.isDown ? route.abort() : json(route, api.signedIn ? session() : null),
  );
  await context.route(`${API}/api/auth/sign-in/email`, (route) => {
    const { email, password } = route.request().postDataJSON() as Record<string, string>;
    if (email !== USER.email || password !== PASSWORD) {
      return json(
        route,
        { code: 'INVALID_EMAIL_OR_PASSWORD', message: 'Invalid email or password' },
        401,
      );
    }
    if (api.twoFactor) return json(route, { twoFactorRedirect: true });
    api.signedIn = true;
    return json(route, { redirect: false, token: 't', user: session().user });
  });
  await context.route(`${API}/api/auth/two-factor/verify-totp`, (route) => {
    const { code } = route.request().postDataJSON() as Record<string, string>;
    if (code !== TOTP) return json(route, { code: 'INVALID_CODE', message: 'Invalid code' }, 401);
    api.signedIn = true;
    return json(route, { token: 't', user: session().user });
  });
  await context.route(`${API}/api/auth/sign-out`, (route) => {
    api.signedIn = false;
    return json(route, { success: true });
  });
}

/** The extension, as the specs reach it. */
export interface Extension {
  worker: Worker;
  /** One of its pages, in a tab: `popup.html`, `options.html`. */
  open(page: string): Promise<Page>;
  /** What the worker does by itself every minute. */
  look(): Promise<void>;
}

/**
 * A Chrome with the extension loaded and the fake API behind it. A persistent
 * context because that is the only kind Chrome loads an extension into;
 * `chromium` because the new headless mode is the one that runs extensions.
 */
export const test = base.extend<{
  api: FakeApi;
  context: BrowserContext;
  extension: Extension;
  signedIn: boolean;
  twoFactor: boolean;
}>({
  signedIn: [true, { option: true }],
  twoFactor: [false, { option: true }],

  api: async ({ signedIn, twoFactor }, use) => {
    await use({ signedIn, twoFactor, isDown: false, leftAt: null, lock: lock(), calls: [] });
  },

  context: async ({ api }, use) => {
    const executablePath = process.env.CHROME_PATH;
    const context = await chromium.launchPersistentContext('', {
      ...(executablePath ? { executablePath } : { channel: 'chromium' }),
      args: [`--disable-extensions-except=${DIST}`, `--load-extension=${DIST}`],
    });
    await serve(context, api);

    // A first install opens the options page (`background/index.ts`), and
    // Chrome may open it by navigating whichever tab is newest. Wait for it
    // before a test opens tabs of its own, or it lands in one of them.
    await expect
      .poll(() => context.pages().some((page) => page.url().endsWith('/options.html')), {
        timeout: 10_000,
      })
      .toBe(true);

    await use(context);
    await context.close();
  },

  extension: async ({ context }, use) => {
    const [running] = context.serviceWorkers();
    const worker = running ?? (await context.waitForEvent('serviceworker'));
    const [options] = context.pages().filter((page) => page.url().endsWith('/options.html'));
    const extension: Extension = {
      worker,
      open: async (name) => {
        const page = await context.newPage();
        await page.goto(`chrome-extension://${new URL(worker.url()).host}/${name}`);
        return page;
      },
      look: () =>
        options.evaluate(() => chrome.runtime.sendMessage({ dopaminita: 1, type: 'lock/changed' })),
    };
    // The install had its own look, maybe before the API above was there to answer it.
    await extension.look();
    await use(extension);
  },
});

export { expect } from '@playwright/test';
