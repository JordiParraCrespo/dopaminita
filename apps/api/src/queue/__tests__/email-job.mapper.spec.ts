import { I18nService } from '@dopaminita/backend-i18n';
import en from '@dopaminita/translations/en/index.json';
import es from '@dopaminita/translations/es/index.json';
import { describe, expect, it } from 'vitest';
import { EmailJobMapper } from '../email-job.mapper';

const i18n = new I18nService({
  bundles: { en, es },
  defaultLocale: 'en',
  defaultTimeZone: 'UTC',
  onMissingKey: () => {},
});

describe('EmailJobMapper', () => {
  const mapper = new EmailJobMapper();

  it.each(['en', 'es'])('has every transactional email key in %s', (locale) => {
    const keys = [
      'emails.common.brandName',
      'emails.common.footer',
      'emails.common.pasteLink',
      'emails.passwordReset.subject',
      'emails.passwordReset.preview',
      'emails.passwordReset.heading',
      'emails.passwordReset.body',
      'emails.passwordReset.action',
      'emails.passwordReset.helper',
      'emails.passwordReset.closing',
      'emails.passwordReset.footerNote',
      'emails.emailVerification.subject',
      'emails.emailVerification.preview',
      'emails.emailVerification.heading',
      'emails.emailVerification.body',
      'emails.emailVerification.action',
      'emails.emailVerification.helper',
      'emails.emailVerification.closing',
      'emails.emailVerification.footerNote',
      'emails.welcome.subject',
      'emails.welcome.preview',
      'emails.welcome.eyebrow',
      'emails.welcome.heading',
      'emails.welcome.greeting',
      'emails.welcome.body',
      'emails.welcome.support',
      'emails.welcome.signoff',
      'emails.guardianNote.footer',
      'emails.guardianNote.helper',
      'emails.guardianNote.closing',
    ];

    expect(keys.filter((key) => !i18n.has(locale, key))).toEqual([]);
  });

  it('builds password reset copy in the selected Spanish locale', () => {
    const email = mapper.toPasswordReset(
      { to: 'ana@example.com', url: 'https://example.com/reset' },
      i18n.for('es'),
    );

    expect(email.locale).toBe('es');
    expect(email.subject).toBe('Restablece tu contraseña');
    expect(email.actionLabel).toBe('Restablecer contraseña');
    expect(email.recipientEmail).toBe('ana@example.com');
    expect(email.footer).toContain('Este es un correo de seguridad');
  });

  it('keeps the words a guardian note came with and adds its own in the same language', () => {
    const email = mapper.toGuardianNote(
      {
        to: 'mum@example.com',
        locale: 'es',
        title: 'Jordi quiere abrir X',
        body: 'Durante 30 minutos.',
        action: 'Responder',
        url: 'https://example.com/g/1',
      },
      i18n.for('es'),
    );

    expect(email.subject).toBe('Jordi quiere abrir X');
    expect(email.heading).toBe('Jordi quiere abrir X');
    expect(email.body).toBe('Durante 30 minutos.');
    expect(email.actionLabel).toBe('Responder');
    expect(email.footer).toBe('Recibes esto porque guardas una llave en Dopaminita.');
  });

  it('never prints the address of a guardian in their mail, which others may be shown', () => {
    const email = mapper.toGuardianNote(
      { to: 'mum@example.com', title: 'T', body: 'B', action: 'A', url: 'https://example.com' },
      i18n.for('en'),
    );

    expect(JSON.stringify(email)).not.toContain('mum@example.com');
  });

  it('takes a guardian note with nothing to open, and refuses one with nothing to say', () => {
    const note = { to: 'a@example.com', title: 'T', body: 'B', action: 'A' };
    expect(mapper.toGuardianNote(note, i18n.for('en')).url).toBeUndefined();
    expect(() => mapper.toGuardianNote({ ...note, body: '' }, i18n.for('en'))).toThrow(
      'Email job is missing body',
    );
  });

  it('rejects malformed internal jobs instead of sending partial mail', () => {
    expect(() => mapper.toLocaleTarget({ userId: 'user-1' })).toThrow('Email job is missing to');
  });
});
