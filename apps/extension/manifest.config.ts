import { SERVICES } from '@dopaminita/shared/constants/lock';

/**
 * The extension's manifest, as code.
 *
 * `manifest.json` is the one file Chrome reads before any of ours, and every
 * line of it is a promise to the person installing: what the extension may
 * touch, where it may talk to, which keys it takes. So it is written here,
 * typed against Chrome's own manifest schema, and generated at build time
 * rather than kept as JSON beside the code — the version comes from
 * `package.json`, the API origin from the root `.env`, and `manifest.spec.ts`
 * holds the permission list to what the code actually uses.
 *
 * The permissions are the least that puts a site to sleep:
 *
 * - `declarativeNetRequest` blocks, by rules Chrome keeps and applies itself:
 *   no request passes through this code.
 * - Host access to the API's origin, which is what lets the session cookie
 *   ride along (Chrome treats a request to a host the extension holds
 *   permission for as same-site), and to the sites of the services the product
 *   knows. Without it Chrome shows its own error page there instead of ours,
 *   and there is nowhere to type the PIN. A site the person adds by hand is
 *   asked for when they say so (`optional_host_permissions`).
 * - `alarms` to put a site back to sleep with every page closed, `storage` to
 *   remember the lock until then, and `notifications` to say that a guardian
 *   answered.
 *
 * Every string a person reads is a `__MSG_*__` reference into `_locales/`,
 * which the build writes from `@dopaminita/translations` (`extension.chrome`).
 */
export interface ManifestInput {
  /** `package.json` version; Chrome wants one to four dot-separated integers. */
  version: string;
  /** Origin of the API, e.g. `http://localhost:3001`. */
  apiUrl: string;
  /**
   * Base64 public key that pins the extension id of an unpacked build, so the
   * API can trust one stable `chrome-extension://<id>` origin. Empty leaves
   * the id to Chrome (derived from the folder path). The Web Store refuses a
   * manifest carrying it; `pnpm zip` strips it.
   */
  publicKey?: string;
}

export const ICON_SIZES = [16, 32, 48, 128] as const;

const icons = Object.fromEntries(ICON_SIZES.map((size) => [size, `icons/icon-${size}.png`]));

const serviceSites = Object.values(SERVICES).flatMap(({ domains }) =>
  domains.map((domain) => `*://*.${domain}/*`),
);

export function defineManifest(input: ManifestInput): chrome.runtime.ManifestV3 {
  const apiOrigin = new URL(input.apiUrl).origin;

  return {
    manifest_version: 3,
    name: '__MSG_extName__',
    short_name: '__MSG_extShortName__',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    version: input.version,
    // An alarm every half a minute, which is what waiting for an answer takes,
    // arrived in 120.
    minimum_chrome_version: '120',
    icons,
    action: {
      default_title: '__MSG_extName__',
      default_popup: 'popup.html',
      default_icon: icons,
    },
    options_ui: { page: 'options.html', open_in_tab: true },
    background: { service_worker: 'background.js', type: 'module' },
    permissions: ['alarms', 'declarativeNetRequest', 'notifications', 'storage'],
    host_permissions: [`${apiOrigin}/*`, ...serviceSites],
    optional_host_permissions: ['*://*/*'],
    // Chrome only answers a site with a page of ours that the site may open.
    web_accessible_resources: [{ resources: ['asleep.html'], matches: ['*://*/*'] }],
    commands: {
      _execute_action: {
        suggested_key: { default: 'Alt+Shift+D' },
      },
    },
    // No inline script, no eval, no remote code: every script is in the
    // package. And no frame: the asleep page is open to every site, and a site
    // that drew it under its own buttons could have a guardian asked.
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'self'; frame-ancestors 'none'",
    },
    ...(input.publicKey ? { key: input.publicKey } : {}),
  };
}
