import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConsoleEmailService } from './console-email.service';
import type { EmailContent } from './email.service';

const url = 'https://acme.test/g/1#a-new-key';
const email: EmailContent = {
  locale: 'en',
  subject: 'Your page',
  preview: '',
  sender: 'Acme',
  pictureUrl: 'https://acme.test/picture.png',
  heading: 'Your page',
  body: 'Here it is.',
  link: { label: 'Open it', url, fallback: 'Or go to' },
  footer: '',
};

/** What is in the log once a guardian's new link was "sent". */
async function logged(nodeEnv: string) {
  const lines: unknown[] = [];
  for (const level of ['log', 'warn'] as const) {
    vi.spyOn(Logger.prototype, level).mockImplementation((line: unknown) => {
      lines.push(line);
    });
  }
  const service = new ConsoleEmailService(new ConfigService({ app: { nodeEnv } }));
  await service.send('guardian-note', 'mum@example.com', email);
  return lines;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ConsoleEmailService', () => {
  it('is the mailbox of who works on it', async () => {
    expect(await logged('development')).toEqual([
      `[GUARDIAN NOTE] To: mum@example.com | Locale: en | URL: ${url}`,
    ]);
  });

  it('says on a server that nothing was sent, and neither to whom nor the link', async () => {
    expect(await logged('production')).toEqual([
      '[GUARDIAN NOTE] Not sent: EMAIL_PROVIDER names nobody who delivers',
    ]);
  });
});
