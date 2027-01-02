import type { EmailService } from '@dopaminita/backend-email';
import { I18nService } from '@dopaminita/backend-i18n';
import en from '@dopaminita/translations/en/index.json';
import es from '@dopaminita/translations/es/index.json';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { describe, expect, it, vi } from 'vitest';
import { EmailJobMapper } from '../email-job.mapper';
import { EmailProcessor } from '../infrastructure/email.processor';

function setup() {
  const email = { send: vi.fn() };
  const locales = {
    resolve: vi.fn(async (userId: string | null, spoken: string | null) =>
      userId === 'user-1' ? 'es' : (spoken ?? 'en'),
    ),
  };
  const i18n = new I18nService({
    bundles: { en, es },
    defaultLocale: 'en',
    defaultTimeZone: 'UTC',
    onMissingKey: () => {},
  });
  const processor = new EmailProcessor(
    email as unknown as EmailService,
    i18n,
    locales,
    new EmailJobMapper('https://dopaminita.example'),
  );
  return { email, locales, processor };
}

describe('EmailProcessor', () => {
  it('renders transactional mail in the language the recipient saved', async () => {
    const { email, locales, processor } = setup();

    await processor.process({
      id: 'job-1',
      name: 'password-reset',
      data: { to: 'ana@example.com', userId: 'user-1', url: 'https://example.com/reset' },
    } as Job);

    expect(locales.resolve).toHaveBeenCalledWith('user-1', null);
    expect(email.send).toHaveBeenCalledWith(
      'password-reset',
      'ana@example.com',
      expect.objectContaining({ locale: 'es', subject: 'Elige una contraseña nueva' }),
    );
  });

  it('writes to a guardian in the language of the job, since they have no account', async () => {
    const { email, processor } = setup();

    await processor.process({
      id: 'job-2',
      name: 'guardian-note',
      data: {
        to: 'mum@example.com',
        locale: 'es',
        title: 'Alex quiere abrir X',
        body: 'Durante 30 minutos.',
        action: 'Responder',
        url: 'https://example.com/g/1',
      },
    } as Job);

    expect(email.send).toHaveBeenCalledWith(
      'guardian-note',
      'mum@example.com',
      expect.objectContaining({ locale: 'es', subject: 'Alex quiere abrir X' }),
    );
  });

  it('fails a job no email has the name of, rather than completing it unsent', async () => {
    const { email, processor } = setup();

    await expect(
      processor.process({ id: 'job-3', name: 'receipt', data: { to: 'ana@example.com' } } as Job),
    ).rejects.toThrow('Unknown email job: receipt');

    expect(email.send).not.toHaveBeenCalled();
  });

  it('logs an email it gave up on once, without the address', () => {
    const { processor } = setup();
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const failed = (attemptsMade: number) =>
      processor.onFailed(
        {
          id: 'job-4',
          name: 'password-reset',
          data: { to: 'ana@example.com' },
          attemptsMade,
          opts: { attempts: 5 },
        } as Job,
        new Error('The mail server did not take an email: EAUTH 535'),
      );

    for (const attempt of [1, 2, 3, 4, 5]) failed(attempt);

    expect(error.mock.calls).toEqual([
      [
        'Email job job-4 (password-reset) was not sent after 5 attempts: The mail server did not take an email: EAUTH 535',
      ],
    ]);
    error.mockRestore();
  });
});
