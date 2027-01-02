import type { EmailContent } from '@dopaminita/backend-email';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Transporter } from 'nodemailer';
import { describe, expect, it, vi } from 'vitest';
import { NodemailerEmailService } from './nodemailer-email.service';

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

function driver(smtp: Record<string, unknown>) {
  const service = new NodemailerEmailService(
    new ConfigService({ email: { from: 'Acme <noreply@acme.test>' }, smtp }),
  );
  const { transporter } = service as unknown as { transporter: Transporter };
  return { service, transporter, options: transporter.options as Record<string, unknown> };
}

describe('NodemailerEmailService', () => {
  it('says who it is from, and carries the same words as text', async () => {
    const { service, transporter } = driver({ host: 'smtp.acme.test', port: 587 });
    const sent = vi.spyOn(transporter, 'sendMail').mockImplementation(async () => ({}));

    await service.send('password-reset', 'ana@example.com', email);

    expect(sent).toHaveBeenCalledWith({
      from: 'Acme <noreply@acme.test>',
      to: 'ana@example.com',
      subject: 'Choose a new password',
      html: expect.stringContaining('You asked for one.'),
      text: expect.stringContaining('You asked for one.'),
    });
  });

  // A mail server repeats the address it refuses, and both the queue and the
  // log keep what is thrown.
  it.each([
    [
      'an answer by its codes',
      {
        message: "Can't send mail - all recipients were rejected: 550 <ana@example.com> unknown",
        code: 'EENVELOPE',
        command: 'RCPT TO',
        response: '550 <ana@example.com> unknown',
        responseCode: 550,
      },
      'EENVELOPE 550',
    ],
    [
      'no answer by what went wrong',
      { message: 'connect ECONNREFUSED 127.0.0.1:587', code: 'ESOCKET', command: 'CONN' },
      'connect ECONNREFUSED 127.0.0.1:587',
    ],
  ])('fails when the server takes nothing, and tells %s', async (_, refusal, reason) => {
    const { service, transporter } = driver({ host: 'smtp.acme.test', port: 587 });
    const error = new Error(refusal.message);
    vi.spyOn(transporter, 'sendMail').mockRejectedValue(Object.assign(error, refusal));
    const line = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    await expect(service.send('password-reset', 'ana@example.com', email)).rejects.toThrow(
      new Error(`The mail server did not take an email: ${reason}`),
    );

    expect(line.mock.calls).toEqual([
      [{ message: 'The mail server did not take an email', command: refusal.command, reason }],
    ]);
    line.mockRestore();
  });

  it('logs in only with both halves of a login', () => {
    const both = driver({ host: 'h', port: 587, user: 'u', pass: 'p' });
    expect(both.options.auth).toEqual({ user: 'u', pass: 'p' });
    expect(driver({ host: 'h', port: 587, user: 'u' }).options.auth).toBeUndefined();
    expect(driver({ host: 'h', port: 587 }).options.auth).toBeUndefined();
  });

  it('speaks TLS from the first byte on 465 alone', () => {
    expect(driver({ host: 'h', port: 465 }).options.secure).toBe(true);
    expect(driver({ host: 'h', port: 587 }).options.secure).toBe(false);
  });
});
