import { describe, expect, it } from 'vitest';
import type { EmailContent } from './email.service';
import { renderEmail } from './render';

const email: EmailContent = {
  locale: 'es',
  subject: 'Alex quiere abrir X',
  preview: 'Durante 30 minutos.',
  sender: 'Dopaminita',
  pictureUrl: 'https://dopaminita.example/characters/dopaminita-icon-192.png',
  heading: 'Alex quiere abrir X',
  body: 'Durante 30 minutos.',
  link: {
    url: 'https://dopaminita.example/g/1?a=b&c=d#token',
    label: 'Abrir mi página',
    helper: 'Ábrelo donde aceptaste la llave.',
    fallback: 'O abre esta dirección:',
  },
  closing: 'Puedes devolver la llave cuando quieras.',
  footer: 'Recibes esto porque guardas una llave.',
};

describe('renderEmail', () => {
  it('says everything twice: once to look at and once as text', async () => {
    const { html, text } = await renderEmail(email);

    expect(html).toContain('lang="es"');
    expect(html).toContain(`src="${email.pictureUrl}"`);
    for (const words of [
      email.heading,
      email.body,
      email.link?.label,
      email.link?.helper,
      email.link?.fallback,
      email.closing,
      email.footer,
    ]) {
      expect(html).toContain(words);
      expect(text).toContain(words);
    }
    // Whole, in both: a link that loses its end opens nothing.
    expect(html).toContain('href="https://dopaminita.example/g/1?a=b&amp;c=d#token"');
    expect(text).toContain(email.link?.url);
  });

  it('has no button, and no gap in the words, when there is nowhere to go', async () => {
    const { html, text } = await renderEmail({ ...email, link: undefined, closing: undefined });

    expect(html).not.toContain('<a');
    expect(text).toContain(email.footer);
    for (const half of [html, text]) expect(half).not.toMatch(/undefined|null|\[object/);
  });

  // A name or a reason reaches it as somebody typed it.
  it('writes markup as text', async () => {
    const typed = '<img src=x onerror=alert(1)>';
    const { html } = await renderEmail({
      ...email,
      preview: typed,
      heading: typed,
      body: typed,
    });

    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<img src=x');
  });
});
