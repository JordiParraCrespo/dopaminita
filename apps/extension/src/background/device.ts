import { hasAccess, KNOWN_SITES } from '@/runtime/access';
import { webAppUrl } from '@/runtime/env';
import { deviceItem, installIdItem } from '@/runtime/items';
import { checkIn, registerDevice } from './api';

const CHECK_IN_EVERY = 30 * 60_000;

/** "Chrome (Mac)": what tells two computers apart in the owner's list. */
export function deviceName(userAgent: string, os: string): string {
  const browser = /\bEdg\//.test(userAgent)
    ? 'Edge'
    : /\bOPR\//.test(userAgent)
      ? 'Opera'
      : 'Chrome';
  const system = { mac: 'Mac', win: 'Windows', cros: 'Chromebook', linux: 'Linux' }[os];
  return system ? `${browser} (${system})` : browser;
}

/** With the account gone there is no list to be on, and nobody to say goodbye to. */
export async function forgetDevice(): Promise<void> {
  await chrome.runtime.setUninstallURL('');
  await deviceItem.set(null);
}

/**
 * Keeps this Chrome on its owner's list of devices, and says whether it can
 * still block: the guardians are told when it no longer can, and when it is
 * uninstalled, by the page Chrome opens then.
 */
export async function report(ownerId: string, now: number): Promise<void> {
  const protection = (await hasAccess(KNOWN_SITES)) ? 'on' : 'off';
  const { version } = chrome.runtime.getManifest();
  const device = await deviceItem.get();

  if (device?.ownerId === ownerId) {
    const isNews = device.protection !== protection || device.version !== version;
    if (!isNews && now - device.seenAt < CHECK_IN_EVERY) return;
    const answer = await checkIn(device.id, { protection, version });
    if (answer === 'failed') return;
    if (answer === 'heard') {
      await deviceItem.set({ ...device, protection, version, seenAt: now });
      return;
    }
  }

  const { os } = await chrome.runtime.getPlatformInfo();
  const installId = await installIdItem.update((id) => id || crypto.randomUUID());
  const registered = await registerDevice({
    kind: 'chrome',
    name: deviceName(navigator.userAgent, os),
    installId,
    protection,
    version,
  });
  if (!registered) return;
  await chrome.runtime.setUninstallURL(`${webAppUrl}/goodbye#${registered.goodbyeToken}`);
  await deviceItem.set({ ownerId, id: registered.id, protection, version, seenAt: now });
}
