import { SERVICES } from '@dopaminita/shared/constants/lock';
import { sitePattern } from './sites';

/**
 * Which sites Chrome lets the extension stand in front of. Without access a
 * site can still be refused, but by Chrome's own error page and not by ours:
 * there is nowhere to type the PIN.
 */

/** What the manifest asks for when it is installed: every site of every known service. */
export const KNOWN_SITES: readonly string[] = Object.values(SERVICES).flatMap(
  ({ domains }) => domains,
);

export function hasAccess(domains: readonly string[]): Promise<boolean> {
  return chrome.permissions.contains({ origins: domains.map(sitePattern) });
}

export async function withoutAccess(domains: readonly string[]): Promise<string[]> {
  const answers = await Promise.all(domains.map((domain) => hasAccess([domain])));
  return domains.filter((_, index) => !answers[index]);
}

/** Has to be the first thing a click does: Chrome only asks the person while the click lasts. */
export function askAccess(domains: readonly string[]): Promise<boolean> {
  return chrome.permissions.request({ origins: domains.map(sitePattern) });
}

export function onAccessChange(callback: () => void): () => void {
  chrome.permissions.onAdded.addListener(callback);
  chrome.permissions.onRemoved.addListener(callback);
  return () => {
    chrome.permissions.onAdded.removeListener(callback);
    chrome.permissions.onRemoved.removeListener(callback);
  };
}

/** Whether the lock holds in Incognito windows, which only the person can switch on. */
export function worksInIncognito(): Promise<boolean> {
  return chrome.extension.isAllowedIncognitoAccess();
}
