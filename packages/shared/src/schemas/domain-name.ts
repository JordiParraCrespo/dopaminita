const LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * The site in what someone typed or pasted: `https://www.Example.com/a?b` is
 * `example.com`. Answers null for anything that is not a public site's name,
 * so an address, a single word or an IP never becomes a rule that matches
 * nothing.
 */
export function toDomainName(input: string): string | null {
  const text = input.trim().toLowerCase();
  if (!text || text.length > 2048 || /\s/.test(text)) return null;
  let host: string;
  try {
    host = new URL(/^[a-z][a-z0-9+.-]*:\/\//.test(text) ? text : `https://${text}`).hostname;
  } catch {
    return null;
  }
  host = host.replace(/\.$/, '').replace(/^www\./, '');
  const labels = host.split('.');
  if (host.length > 253 || labels.length < 2 || !labels.every((label) => LABEL.test(label))) {
    return null;
  }
  return /^[a-z]/.test(labels[labels.length - 1]) ? host : null;
}
