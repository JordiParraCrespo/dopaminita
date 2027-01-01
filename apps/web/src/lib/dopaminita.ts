import { consumerModules } from '@dopaminita/frontend-consumer';
import { DopaminitaApp } from '@dopaminita/frontend-core/di';
import { LocalStorageService } from '@dopaminita/frontend-web';
import { webAuthClient } from './auth-client';

export const app = DopaminitaApp.create({
  // Same-origin by default: the Vite dev server proxies `/api` to the API so
  // the session cookie is sent with every request. Set VITE_API_URL only when
  // the API is served from a different origin behind a shared domain in
  // production.
  apiBaseUrl: import.meta.env.VITE_API_URL ?? '',
  storage: new LocalStorageService(),
  authClient: webAuthClient,
  modules: [
    // Loading the consumer product's modules is what makes this app that product.
    ...consumerModules,
  ],
});
