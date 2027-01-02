import {
  heyApiSdk as api,
  heyApiClient,
  type LockResponseDto,
  type RegisterDeviceRequest,
  type RegisteredDeviceResponseDto,
} from '@dopaminita/api-client';
import { apiBaseUrl } from '@/runtime/env';

/** The worker's own way to the API: the generated client, with the browser's session cookie. */
heyApiClient.setConfig({ baseUrl: apiBaseUrl, credentials: 'include' });

const PATIENCE = 10_000;
const soon = () => AbortSignal.timeout(PATIENCE);

/** The lock of whoever is signed in. Null when nobody is, and when there is no answer. */
export async function readLock(): Promise<LockResponseDto | null> {
  const { data } = await api.getLock({ signal: soon() });
  return data ?? null;
}

/**
 * Whether that account was deleted. Only a date says so: no answer, or one
 * that is not understood, is not a yes.
 */
export async function hasLeft(ownerId: string): Promise<boolean> {
  const { data } = await api.getFarewell({ path: { ownerId }, signal: soon() });
  return !Number.isNaN(Date.parse(data?.leftAt ?? ''));
}

export async function registerDevice(
  body: RegisterDeviceRequest,
): Promise<RegisteredDeviceResponseDto | null> {
  const { data } = await api.registerDevice({ body, signal: soon() });
  return data ?? null;
}

/** `unknown` when the device is on nobody's list any more, or not on this person's. */
export async function checkIn(
  id: string,
  body: Pick<RegisterDeviceRequest, 'protection' | 'version'>,
): Promise<'heard' | 'unknown' | 'failed'> {
  const { response } = await api.checkInDevice({ path: { id }, body, signal: soon() });
  if (response?.ok) return 'heard';
  return response?.status === 404 ? 'unknown' : 'failed';
}
