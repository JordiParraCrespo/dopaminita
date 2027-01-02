import { patientFetch } from './patience';

export type ApiClientConfig = {
  baseUrl: string;
  credentials?: RequestCredentials;
};

/** Point the generated client at the API; an app does it once, as it starts. */
export async function applyApiClientConfig(config: ApiClientConfig): Promise<void> {
  const { client } = await import('./generated/client.gen');
  client.setConfig({
    baseUrl: config.baseUrl,
    credentials: config.credentials ?? 'include',
    fetch: patientFetch,
  });
}
