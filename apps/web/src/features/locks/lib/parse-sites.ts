import { toDomainName } from '@dopaminita/shared/schemas/domain-name';

/** The sites in what was typed, one per line or with commas, and the first that is not one. */
export function parseSites(text: string): { sites: string[]; invalid: string | null } {
  const sites = new Set<string>();
  for (const part of text.split(/[\s,;]+/)) {
    if (!part) continue;
    const site = toDomainName(part);
    if (!site) return { sites: [], invalid: part };
    sites.add(site);
  }
  return { sites: [...sites], invalid: null };
}
