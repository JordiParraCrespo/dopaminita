/**
 * A site that is asleep is answered by this extension's own page, with the
 * address that was refused after the `#`: nothing of it is kept or sent, and
 * it is where to go once the site is awake.
 */
const ASLEEP_PAGE = 'asleep.html';

/** A site and its subdomains, as Chrome writes them in permissions and queries. */
export const sitePattern = (domain: string) => `*://*.${domain}/*`;

export function covers(domains: readonly string[], host: string): boolean {
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function asleepUrl(address: string): string {
  return `${chrome.runtime.getURL(ASLEEP_PAGE)}#${address}`;
}

/**
 * The address in the asleep page's own. Null for anything but a web page: any
 * site may link to that page, so what is in it is not to be trusted.
 */
export function refusedAddress(hash: string): URL | null {
  const address = hash.replace(/^#/, '');
  if (!URL.canParse(address)) return null;
  const url = new URL(address);
  return /^https?:$/.test(url.protocol) ? url : null;
}
