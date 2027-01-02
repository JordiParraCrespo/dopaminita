import type { EmailContent } from '@dopaminita/backend-email';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResendEmailService } from './resend-email.service';

const email: EmailContent = {
  locale: 'en',
  subject: 'Choose a new password',
  preview: '',
  sender: 'Acme',
  pictureUrl: 'https://acme.test/picture.png',
  heading: 'Choose a new password',
  body: 'You asked for one.',
  footer: '',
};

/** The driver over a Resend that answers `answer`, and every line it logged. */
function driver(answer: unknown) {
  const service = new ResendEmailService(
    new ConfigService({
      email: { from: 'Acme <noreply@acme.test>' },
      resend: { apiKey: 're_test' },
    }),
  );
  const { resend } = service as unknown as { resend: Resend };
  const sent = vi.spyOn(resend.emails, 'send').mockResolvedValue(answer as never);
  const lines: unknown[] = [];
  for (const level of ['error', 'debug'] as const) {
    vi.spyOn(Logger.prototype, level).mockImplementation((line: unknown) => {
      lines.push(line);
    });
  }
  return { service, sent, lines };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ResendEmailService', () => {
  // `emails.send()` resolves with the error instead of throwing it: let through,
  // the queue would count a refused email as sent.
  it('rejects a send Resend refused, and says so without the address it quotes', async () => {
    const { service, lines } = driver({
      data: null,
      error: { name: 'validation_error', statusCode: 422, message: 'Invalid: ana@example.com' },
    });

    await expect(service.send('password-reset', 'ana@example.com', email)).rejects.toThrow(
      new Error('Resend failed to send an email: validation_error'),
    );

    expect(lines).toEqual([
      { message: 'Resend failed to send an email', code: 'validation_error', status: 422 },
    ]);
  });

  it('logs a sent email by its id alone', async () => {
    const { service, lines } = driver({ data: { id: 'mail-1' }, error: null });

    await service.send('password-reset', 'ana@example.com', email);

    expect(lines).toEqual([{ message: 'Resend sent an email', emailId: 'mail-1' }]);
  });

  it('says who it is from, and carries the same words as text', async () => {
    const { service, sent } = driver({ data: { id: 'mail-1' }, error: null });

    await service.send('password-reset', 'ana@example.com', email);

    expect(sent).toHaveBeenCalledWith({
      from: 'Acme <noreply@acme.test>',
      to: 'ana@example.com',
      subject: 'Choose a new password',
      html: expect.stringContaining('You asked for one.'),
      text: expect.stringContaining('You asked for one.'),
    });
  });
});
