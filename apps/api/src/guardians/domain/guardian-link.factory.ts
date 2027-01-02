/** Where a guardian's page is, on the web app at `origin`. */
export function guardianUrl(origin: string, guardianId: string): string {
  return `${withoutSlash(origin)}/g/${guardianId}`;
}

/**
 * The manifest that puts a guardian's page on a Home Screen. The code is in its
 * address, because newer Safaris ask for a manifest without any cookie. It is in
 * the query, which neither the web server nor the API writes to a log.
 */
export function manifestPath(guardianId: string, code: string): string {
  return `/api/v1/guardian/${guardianId}/manifest.webmanifest?from=${encodeURIComponent(code)}`;
}

/** Where that app starts. It has none of the browser's cookies, so it brings the code. */
export function homeScreenPath(guardianId: string, code: string): string {
  return `/g/${guardianId}?from=${encodeURIComponent(code)}`;
}

/** The token sits after the `#`, which browsers keep to themselves: no server log holds it. */
export function inviteUrl(origin: string, token: string): string {
  return `${withoutSlash(origin)}/g/join#${token}`;
}

function withoutSlash(origin: string): string {
  return origin.replace(/\/$/, '');
}
