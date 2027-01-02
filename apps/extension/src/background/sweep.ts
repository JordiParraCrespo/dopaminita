import { webAppUrl } from '@/runtime/env';
import { snapshotItem } from '@/runtime/items';
import { asleepUrl, covers, sitePattern } from '@/runtime/sites';
import { standing } from '@/runtime/snapshot';

/** A page of the web, other than those of the web app: the guardians answer there. */
const isSite = (address: string) =>
  /^https?:/.test(address) && new URL(address).host !== new URL(webAppUrl).host;

const leave = async (tabId: number, address: string) => {
  await chrome.tabs.update(tabId, { url: asleepUrl(address) });
};

/**
 * Takes the tabs that are on these sites to the asleep page: a rule only stops
 * what is yet to be loaded. A page may ask "leave this site?" and be told no,
 * so this runs again with every look at the lock.
 */
export async function sweep(domains: readonly string[]): Promise<void> {
  if (domains.length === 0) return;
  const tabs = await chrome.tabs.query({ url: domains.map(sitePattern) });
  await Promise.allSettled(
    tabs.map(async ({ id, url }) => {
      // Chrome finds a tab by where it is going, and answers with where it still
      // is: an asleep page that is being opened anew has to be left alone.
      if (id !== undefined && url && isSite(url)) await leave(id, url);
    }),
  );
}

/**
 * The same for one tab, the moment it arrives. Going back, and a site that
 * answers from its own cache, never ask the network, so no rule sees them.
 * Chrome says the address only of sites the extension may stand in front of.
 */
export async function keepShut(tabId: number, address: string): Promise<void> {
  if (!isSite(address)) return;
  const snapshot = await snapshotItem.get();
  if (!snapshot) return;
  const { lock, now } = standing(snapshot);
  if (covers(lock.lockedDomains(now), new URL(address).hostname)) await leave(tabId, address);
}
