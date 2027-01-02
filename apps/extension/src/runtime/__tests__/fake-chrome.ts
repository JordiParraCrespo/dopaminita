import en from '@dopaminita/translations/en';

/**
 * An in-memory `chrome`, as much of it as the extension touches: storage with
 * its change feed, the message bus between contexts, and a browser with tabs,
 * alarms, rules, permissions and notifications (`FakeBrowser`).
 *
 * A context is a set of `onMessage` listeners and an id. `sendMessage` from
 * one context reaches every *other* context's listeners — Chrome never
 * delivers a page's message to its own listeners — and resolves with the
 * first reply, as Chrome does. Tests build a worker and a page and talk across.
 */
type Listener = (
  message: unknown,
  sender: chrome.runtime.MessageSender,
  sendResponse: (reply: unknown) => void,
) => boolean | undefined;

export const EXTENSION_ID = 'abcdefghijklmnopabcdefghijklmnop';

export interface FakeTab {
  id: number;
  url: string;
  /** Where it is going, while that has not arrived. */
  pendingUrl?: string;
}

/** `_locales/en`, put together as `vite.config.ts` does. */
const MESSAGES: Record<string, string> = {
  ...en.extension.chrome,
  ...Object.fromEntries(
    Object.entries(en.lock.replies).map(([key, reply]) => [`reply_${key}`, reply]),
  ),
};

/** What a person would see of this browser, and what a test sets up in it. */
export interface FakeBrowser {
  /** In the order they were opened. */
  tabs: FakeTab[];
  /** A page that answers "leave this site?" with no: its tab stays where it is. */
  refusesToLeave: Set<number>;
  /** The domains the person lets the extension stand in front of. */
  access: Set<string>;
  /** What the person answers when they are asked for more. */
  grants: boolean;
  incognito: boolean;
  rules: chrome.declarativeNetRequest.Rule[];
  /** How often the rules were written: each one empties Chrome's memory cache. */
  rulesWritten: number;
  alarms: Record<string, { periodInMinutes?: number; scheduledTime: number }>;
  badge: string;
  notifications: Record<string, { title: string; message: string }>;
  uninstallUrl: string;
  os: string;
  version: string;
  /** The extension's own pages that are open in a tab. */
  pages: { tabId: number; windowId: number; documentUrl: string }[];
  activeTab: number | null;
}

/** Chrome's `*://*.domain/*`, for what the extension asks of it: a domain and its subdomains. */
const domainOf = (pattern: string) => pattern.replace(/^\*:\/\/\*\./, '').replace(/\/\*$/, '');
const isUnder = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** `onSomething`, and what makes it happen. */
function createEvent<Args extends unknown[]>() {
  const listeners = new Set<(...args: Args) => unknown>();
  return {
    event: {
      addListener: (listener: (...args: Args) => unknown) => void listeners.add(listener),
      removeListener: (listener: (...args: Args) => unknown) => void listeners.delete(listener),
    },
    emit: (...args: Args) => {
      for (const listener of listeners) listener(...args);
    },
  };
}

function createArea() {
  let data: Record<string, unknown> = {};
  return {
    data: () => data,
    reset: () => {
      data = {};
    },
    area: null as unknown as chrome.storage.StorageArea,
  };
}

export interface FakeChrome {
  chrome: typeof chrome;
  /** Make the next calls come from this context: its listeners, its sender. */
  as(context: string): void;
  /** Deliver `message` as if `sender` sent it — a web page, another extension. */
  sendFrom(sender: chrome.runtime.MessageSender, message: unknown): Promise<unknown>;
  storage: Record<'local' | 'session' | 'sync', Record<string, unknown>>;
  browser: FakeBrowser;
  emit: {
    installed(reason: string): void;
    startup(): void;
    alarm(name: string): void;
    accessChanged(): void;
    tabUpdated(tabId: number, change: { url?: string; status?: string }, tab?: FakeTab): void;
    notificationClicked(id: string): void;
  };
}

export function createFakeChrome(): FakeChrome {
  const listeners = new Map<string, Set<Listener>>();
  const changeListeners = new Set<
    (changes: Record<string, chrome.storage.StorageChange>, area: string) => void
  >();
  let current = 'worker';

  const contextListeners = (context: string) => {
    let set = listeners.get(context);
    if (!set) {
      set = new Set();
      listeners.set(context, set);
    }
    return set;
  };

  const deliver = (from: string, message: unknown, sender: chrome.runtime.MessageSender) =>
    new Promise((resolve, reject) => {
      let pending = 0;
      let answered = false;
      for (const [context, set] of listeners) {
        if (context === from) continue;
        for (const listener of set) {
          const keepsOpen = listener(structuredClone(message), sender, (reply) => {
            if (answered) return;
            answered = true;
            resolve(structuredClone(reply));
          });
          if (keepsOpen === true) pending += 1;
        }
      }
      if (pending === 0 && !answered) {
        reject(new Error('Could not establish connection. Receiving end does not exist.'));
      }
    });

  const areas = { local: createArea(), session: createArea(), sync: createArea() };
  for (const [name, holder] of Object.entries(areas)) {
    holder.area = {
      get: async (keys?: string | string[] | null) => {
        const data = holder.data();
        if (keys === null || keys === undefined) return structuredClone(data);
        const wanted = Array.isArray(keys) ? keys : [keys];
        return Object.fromEntries(
          wanted.filter((key) => key in data).map((key) => [key, structuredClone(data[key])]),
        );
      },
      set: async (items: Record<string, unknown>) => {
        const data = holder.data();
        const changes: Record<string, chrome.storage.StorageChange> = {};
        for (const [key, value] of Object.entries(items)) {
          changes[key] = { oldValue: data[key], newValue: structuredClone(value) };
          data[key] = structuredClone(value);
        }
        for (const listener of changeListeners) listener(changes, name);
      },
      remove: async (keys: string | string[]) => {
        const data = holder.data();
        const changes: Record<string, chrome.storage.StorageChange> = {};
        for (const key of Array.isArray(keys) ? keys : [keys]) {
          if (!(key in data)) continue;
          changes[key] = { oldValue: data[key] };
          delete data[key];
        }
        for (const listener of changeListeners) listener(changes, name);
      },
    } as unknown as chrome.storage.StorageArea;
  }

  const browser: FakeBrowser = {
    tabs: [],
    refusesToLeave: new Set(),
    access: new Set(),
    grants: true,
    incognito: false,
    rules: [],
    rulesWritten: 0,
    alarms: {},
    badge: '',
    notifications: {},
    uninstallUrl: '',
    os: 'mac',
    version: '1.0.0',
    pages: [],
    activeTab: null,
  };
  const installed = createEvent<[{ reason: string }]>();
  const startup = createEvent<[]>();
  const alarm = createEvent<[{ name: string }]>();
  const accessAdded = createEvent<[]>();
  const accessRemoved = createEvent<[]>();
  const tabUpdated = createEvent<[number, object, object]>();
  const notificationClicked = createEvent<[string]>();

  const fake = {
    runtime: {
      id: EXTENSION_ID,
      getURL: (page: string) => `chrome-extension://${EXTENSION_ID}/${page}`,
      getManifest: () => ({ version: browser.version }),
      getPlatformInfo: async () => ({ os: browser.os }),
      setUninstallURL: async (url: string) => {
        browser.uninstallUrl = url;
      },
      openOptionsPage: async () => {
        browser.tabs.push({
          id: browser.tabs.length + 1,
          url: fake.runtime.getURL('options.html'),
        });
      },
      getContexts: async () => structuredClone(browser.pages),
      OnInstalledReason: { INSTALL: 'install', UPDATE: 'update' },
      onInstalled: installed.event,
      onStartup: startup.event,
      onMessage: {
        addListener: (listener: Listener) => contextListeners(current).add(listener),
        removeListener: (listener: Listener) => contextListeners(current).delete(listener),
      },
      sendMessage: (message: unknown) => deliver(current, message, { id: EXTENSION_ID }),
    },
    tabs: {
      query: async ({ url = [] }: { url?: string[] }) => {
        const domains = url.map(domainOf);
        return browser.tabs.filter((tab) => {
          const { hostname, protocol } = new URL(tab.pendingUrl ?? tab.url);
          return /^https?:/.test(protocol) && domains.some((domain) => isUnder(hostname, domain));
        });
      },
      create: async ({ url }: { url: string }) => {
        browser.tabs.push({ id: browser.tabs.length + 1, url });
      },
      update: async (tabId: number, { url, active }: { url?: string; active?: boolean }) => {
        const tab = browser.tabs.find(({ id }) => id === tabId);
        if (!tab) throw new Error(`No tab with id: ${tabId}.`);
        if (active) browser.activeTab = tabId;
        if (url && !browser.refusesToLeave.has(tabId)) tab.url = url;
        return tab;
      },
      onUpdated: tabUpdated.event,
    },
    windows: { update: async () => {} },
    alarms: {
      get: async (name: string) => browser.alarms[name] && { name, ...browser.alarms[name] },
      create: async (name: string, info: { when?: number; periodInMinutes?: number }) => {
        browser.alarms[name] = {
          periodInMinutes: info.periodInMinutes,
          scheduledTime: info.when ?? Date.now() + (info.periodInMinutes ?? 0) * 60_000,
        };
      },
      clear: async (name: string) => delete browser.alarms[name],
      onAlarm: alarm.event,
    },
    action: {
      setBadgeText: async ({ text }: { text: string }) => {
        browser.badge = text;
      },
    },
    declarativeNetRequest: {
      // Chrome answers with the keys in an order of its own.
      getDynamicRules: async () =>
        browser.rules.map((rule) =>
          Object.fromEntries(Object.entries(structuredClone(rule)).reverse()),
        ),
      updateDynamicRules: async ({
        removeRuleIds = [],
        addRules = [],
      }: chrome.declarativeNetRequest.UpdateRuleOptions) => {
        browser.rulesWritten += 1;
        browser.rules = [
          ...browser.rules.filter(({ id }) => !removeRuleIds.includes(id)),
          ...structuredClone(addRules),
        ];
      },
    },
    permissions: {
      contains: async ({ origins = [] }: { origins?: string[] }) =>
        origins.map(domainOf).every((domain) => browser.access.has(domain)),
      request: async ({ origins = [] }: { origins?: string[] }) => {
        if (!browser.grants) return false;
        for (const origin of origins) browser.access.add(domainOf(origin));
        accessAdded.emit();
        return true;
      },
      onAdded: accessAdded.event,
      onRemoved: accessRemoved.event,
    },
    notifications: {
      create: async (id: string, { title, message }: { title: string; message: string }) => {
        browser.notifications[id] = { title, message };
      },
      clear: async (id: string) => delete browser.notifications[id],
      onClicked: notificationClicked.event,
    },
    extension: { isAllowedIncognitoAccess: async () => browser.incognito },
    i18n: {
      // Chrome answers an unknown key with nothing.
      getMessage: (key: string, names: string[] = []) =>
        key in MESSAGES ? MESSAGES[key].replace('$1', names[0] ?? '') : '',
    },
    storage: {
      local: areas.local.area,
      session: areas.session.area,
      sync: areas.sync.area,
      onChanged: {
        addListener: (listener: never) => changeListeners.add(listener),
        removeListener: (listener: never) => changeListeners.delete(listener),
      },
    },
  };

  return {
    browser,
    emit: {
      installed: (reason) => installed.emit({ reason }),
      startup: startup.emit,
      alarm: (name) => alarm.emit({ name }),
      accessChanged: accessRemoved.emit,
      tabUpdated: (tabId, change, tab = { id: tabId, url: change.url ?? '' }) =>
        tabUpdated.emit(tabId, change, tab),
      notificationClicked: notificationClicked.emit,
    },
    chrome: fake as unknown as typeof chrome,
    as(context) {
      current = context;
    },
    sendFrom: (sender, message) => deliver('elsewhere', message, sender),
    storage: {
      get local() {
        return areas.local.data();
      },
      get session() {
        return areas.session.data();
      },
      get sync() {
        return areas.sync.data();
      },
    },
  };
}
