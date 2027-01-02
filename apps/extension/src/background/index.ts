import { connectDevReload } from '@/runtime/dev-reload';
import { webAppUrl } from '@/runtime/env';
import { snapshotItem } from '@/runtime/items';
import { listen } from '@/runtime/messaging';
import { asleepUrl } from '@/runtime/sites';
import { standing } from '@/runtime/snapshot';
import { openOptions, showPage } from '@/runtime/tabs';
import { keepShut } from './sweep';
import { sync } from './sync';

/**
 * The service worker: what keeps the sites asleep, with no page open and
 * nobody signed in. Chrome stops it after thirty idle seconds and starts it
 * again for the next event, so it keeps no state in memory (`runtime/items.ts`
 * has it) and adds every listener here, at the top level: the event that woke
 * it only reaches listeners added in its first turn.
 *
 * Everything that may have changed the lock ends in `sync`, which asks for it
 * and makes this Chrome agree.
 */

chrome.runtime.onInstalled.addListener(({ reason }) => {
  // The first thing to do is to sign in, and the options page is where.
  if (reason === chrome.runtime.OnInstalledReason.INSTALL) void openOptions();
  void sync();
});
chrome.runtime.onStartup.addListener(() => void sync());
chrome.alarms.onAlarm.addListener(() => void sync());
chrome.permissions.onAdded.addListener(() => void sync());
chrome.permissions.onRemoved.addListener(() => void sync());

chrome.tabs.onUpdated.addListener((tabId, { url, status }, tab) => {
  const address = url ?? (status === 'loading' ? tab.url : undefined);
  if (address) void keepShut(tabId, address);
});

chrome.notifications.onClicked.addListener((id) => {
  void chrome.notifications.clear(id);
  void answerPage().then(showPage);
});

const changed = async () => {
  await sync();
  return undefined;
};
listen({ 'lock/changed': changed, 'session/changed': changed });

/** Where the PIN is typed: the page of the site that was asked for, or the owner's chat. */
async function answerPage(): Promise<string> {
  const snapshot = await snapshotItem.get();
  const lock = snapshot && standing(snapshot).lock;
  const asked = lock?.request?.blocks[0]?.id;
  const site = lock?.blocks.find(({ id }) => id === asked)?.domains[0];
  return site ? asleepUrl(`https://${site}/`) : `${webAppUrl}/home`;
}

if (import.meta.env.DEV) connectDevReload();
