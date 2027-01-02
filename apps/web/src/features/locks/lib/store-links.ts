import type { DeviceKind } from '@dopaminita/shared/constants/lock';

/** Where each of Dopaminita's apps is installed from. Null until it is published somewhere. */
export const STORE_LINKS: Record<DeviceKind, string | null> = {
  iphone: import.meta.env.VITE_IPHONE_APP_URL || null,
  chrome: import.meta.env.VITE_CHROME_EXTENSION_URL || null,
};
