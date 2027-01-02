/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API origin. Empty means same-origin (the dev server proxies `/api`). */
  readonly VITE_API_URL?: string;
  /** Where the iPhone app is downloaded. Unset while it is in no store. */
  readonly VITE_IPHONE_APP_URL?: string;
  /** Where the Chrome extension is installed from. Unset while it is in no store. */
  readonly VITE_CHROME_EXTENSION_URL?: string;
  /** Who answers about privacy. Unset, the legal pages name nobody. */
  readonly VITE_CONTACT_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** App version, injected by Vite from `package.json`. */
declare const __APP_VERSION__: string;
