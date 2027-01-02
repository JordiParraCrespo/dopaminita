import { consumerModules } from '@dopaminita/frontend-consumer';
import { DopaminitaApp } from '@dopaminita/frontend-core/di';
import { apiBaseUrl } from '@/runtime/env';
import { ChromeStorageService } from '@/runtime/storage';
import { extensionAuthClient } from './auth-client';

/**
 * The kernel, one per extension page: they are separate documents, and agree
 * through what they share, which is the cookie jar, `chrome.storage` and the
 * `session/changed` message. The service worker builds none.
 */
export const app = DopaminitaApp.create({
  // Never same-origin: an extension page's origin is chrome-extension://.
  apiBaseUrl,
  storage: new ChromeStorageService(),
  authClient: extensionAuthClient,
  modules: [
    // Loading the consumer product's modules is what makes this app that product.
    ...consumerModules,
  ],
});
