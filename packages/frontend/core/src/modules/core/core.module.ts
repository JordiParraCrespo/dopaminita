import { applyApiClientConfig, OpenAPI } from '@dopaminita/api-client';
import { ContainerModule } from 'inversify';
import { TOKENS } from '../../di/tokens';
import type { IAnalyticsClient } from '../analytics/analytics.client';
import { NoopAnalyticsClient } from '../analytics/noop-analytics.client';
import type { IAuthClient } from '../auth/auth.client';
import type { IStorageService } from './storage.service';

export interface CoreModuleConfig {
  apiBaseUrl: string;
  storage: IStorageService;
  authClient: IAuthClient;
  /**
   * Platform-specific analytics adapter. Optional: with no provider configured
   * the app falls back to a no-op client, so it runs without an analytics
   * account.
   */
  analytics?: IAnalyticsClient;
}

export function createCoreModule(config: CoreModuleConfig): ContainerModule {
  return new ContainerModule(({ bind }) => {
    // The session is a cookie the browser sends by itself, once a request
    // includes credentials.
    OpenAPI.BASE = config.apiBaseUrl;
    OpenAPI.WITH_CREDENTIALS = true;
    OpenAPI.CREDENTIALS = 'include';
    void applyApiClientConfig({ baseUrl: config.apiBaseUrl, credentials: 'include' });

    bind<IStorageService>(TOKENS.StorageService).toConstantValue(config.storage);
    bind<IAuthClient>(TOKENS.AuthClient).toConstantValue(config.authClient);
    bind<IAnalyticsClient>(TOKENS.AnalyticsClient).toConstantValue(
      config.analytics ?? new NoopAnalyticsClient(),
    );
  });
}
