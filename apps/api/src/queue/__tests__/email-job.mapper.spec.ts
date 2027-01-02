import { EMAIL_KINDS } from '@dopaminita/backend-email';
import { I18nService } from '@dopaminita/backend-i18n';
import en from '@dopaminita/translations/en/index.json';
import es from '@dopaminita/translations/es/index.json';
import { describe, expect, it } from 'vitest';
import { EmailJobMapper } from '../email-job.mapper';

const missing: string[] = [];
const i18n = new I18nService({
  bundles: { en, es },
  defaultLocale: 'en',
  defaultTimeZone: 'UTC',
  onMissingKey: (locale, key) => missing.push(`${locale} ${key}`),
});

const url = 'https://dopaminita.example/somewhere';
const jobs = {
  'password-reset': { to: 'ana@example.com', url },
  'email-verification': { to: 'ana@example.com', name: 'Ana', url },
  'guardian-note': {
    to: 'mum@example.com',
    title: 'Alex quiere abrir X',
    body: 'Durante 30 minutos.',
    action: 'Responder',
    helper: 'Ábrelo donde aceptaste la llave.',
    url,
  },
};

describe('EmailJobMapper', () => {
  const mapper = new EmailJobMapper('https://dopaminita.example');

  it.each(EMAIL_KINDS.flatMap((kind) => ['en', 'es'].map((locale) => ({ kind, locale }))))(
    'has every word of $kind in $locale',
    ({ kind, locale }) => {
      const email = mapper.toEmail(kind, jobs[kind], i18n.for(locale));

      expect(missing).toEqual([]);
      expect(JSON.stringify(email)).not.toMatch(/\{\{|emails\.|undefined/);
      expect(email).toMatchObject({
        locale,
        sender: 'Dopaminita',
        pictureUrl: 'https://dopaminita.example/characters/dopaminita-icon-192.png',
        link: { url },
      });
    },
  );

  it('greets a new account by name, in its language', () => {
    const email = mapper.toEmail('email-verification', jobs['email-verification'], i18n.for('es'));

    expect(email.heading).toBe('¡Hola, Ana! ¿Es este tu correo?');
    expect(email.subject).toBe('Confirma tu correo');
  });

  it('keeps the words a guardian note came with and adds its own in the same language', () => {
    const email = mapper.toEmail('guardian-note', jobs['guardian-note'], i18n.for('es'));

    expect(email).toMatchObject({
      subject: 'Alex quiere abrir X',
      heading: 'Alex quiere abrir X',
      body: 'Durante 30 minutos.',
      link: { label: 'Responder', helper: 'Ábrelo donde aceptaste la llave.' },
      footer: 'Recibes esto porque guardas una llave en Dopaminita.',
    });
  });

  // A new link opens anywhere: "where you accepted the key" would send them back
  // to the browser they no longer have.
  it('says where to open a note only when the note does', () => {
    const { helper: _, ...note } = jobs['guardian-note'];
    const email = mapper.toEmail('guardian-note', note, i18n.for('en'));

    expect(email.link?.helper).toBeUndefined();
  });

  it('never prints the address of a guardian in their mail, which others may be shown', () => {
    const email = mapper.toEmail('guardian-note', jobs['guardian-note'], i18n.for('en'));

    expect(JSON.stringify(email)).not.toContain('mum@example.com');
  });

  it('says goodbye without a link, and without calling them a guardian', () => {
    const { url: _, ...note } = jobs['guardian-note'];
    const email = mapper.toEmail('guardian-note', note, i18n.for('en'));

    expect(email.link).toBeUndefined();
    expect(email.closing).toBeUndefined();
    expect(email.footer).toBe(
      'You get this because you held a key on Dopaminita. It is the last one.',
    );
  });

  it('rejects malformed internal jobs instead of sending partial mail', () => {
    const t = i18n.for('en');
    const reset = (data: unknown) => () => mapper.toEmail('password-reset', data, t);
    expect(() => mapper.toLocaleTarget({ userId: 'user-1' })).toThrow('Email job is missing to');
    expect(reset({ to: 'ana@example.com' })).toThrow('Email job is missing url');
    expect(reset(['url'])).toThrow('Email job data must be an object');
    expect(() =>
      mapper.toEmail('guardian-note', { ...jobs['guardian-note'], body: '' }, t),
    ).toThrow('Email job is missing body');
  });
});
