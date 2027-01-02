import { readFile } from 'node:fs/promises';
import { API_LOG } from '../playwright.config';

/**
 * The emails the API "sent". With `EMAIL_PROVIDER=console` it logs each one
 * instead, so its log is the mailbox, and a link can be followed from the
 * email to the page without a mail server.
 */

/**
 * The logger colours its lines when it thinks somebody is watching, as it does
 * on GitHub, and an escape sequence right after a link ends up in the link.
 */
// biome-ignore lint/suspicious/noControlCharactersInRegex: the escape character is what this matches
const ANSI_SGR = /\u001B\[[0-9;]*m/g;

async function readLog(): Promise<string> {
  try {
    return (await readFile(API_LOG, 'utf8')).replace(ANSI_SGR, '');
  } catch {
    return '';
  }
}

/** The link of the last email of a kind. A worker sends it, a moment after the answer. */
export async function waitForEmailUrl(
  kind: 'EMAIL VERIFICATION' | 'PASSWORD RESET',
  email: string,
  timeoutMs = 15_000,
): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  const pattern = new RegExp(
    `\\[${kind}\\] To: ${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\|[^\\n]*?URL: (\\S+)`,
    'g',
  );

  while (Date.now() < deadline) {
    const log = await readLog();
    const matches = [...log.matchAll(pattern)];
    const last = matches.at(-1);
    if (last) return last[1];
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No "${kind}" email for ${email} appeared in ${API_LOG} within ${timeoutMs}ms`);
}

export async function emailWasSent(kind: string, email: string): Promise<boolean> {
  const log = await readLog();
  return log.includes(`[${kind}] To: ${email}`);
}
