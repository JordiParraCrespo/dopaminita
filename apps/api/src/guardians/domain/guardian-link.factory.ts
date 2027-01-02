/** Where a guardian's page is, on the web app at `origin`. */
export function guardianUrl(origin: string, guardianId: string): string {
  return `${withoutSlash(origin)}/g/${guardianId}`;
}

/** The token sits after the `#`, which browsers keep to themselves: no server log holds it. */
export function inviteUrl(origin: string, token: string): string {
  return `${withoutSlash(origin)}/g/join#${token}`;
}

function withoutSlash(origin: string): string {
  return origin.replace(/\/$/, '');
}
