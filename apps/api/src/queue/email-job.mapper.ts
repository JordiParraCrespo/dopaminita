import { EMAIL_KINDS, type EmailContent, type EmailKind } from '@dopaminita/backend-email';
import type { LocalizedFormatter } from '@dopaminita/backend-i18n';

export interface EmailLocaleTarget {
  to: string;
  /** Nobody's, for a guardian: they have no account. */
  userId: string | null;
  /** What was spoken where the email was asked for. */
  locale: string | null;
}

/**
 * Turns what a job carries into an email in finished words.
 *
 * The processor resolves one recipient locale, binds a formatter to it, and
 * hands both to this mapper, so the template depends on neither Nest, the
 * translation package, nor whichever driver delivers it. Copy lives under
 * `emails.*` in `packages/translations`; a guardian's note brings its own.
 */
export class EmailJobMapper {
  /** @param webUrl Where the web app is: it serves the picture, too. */
  constructor(private readonly webUrl: string) {}

  toKind(name: string): EmailKind {
    const kind = EMAIL_KINDS.find((known) => known === name);
    if (!kind) throw new Error(`Unknown email job: ${name}`);
    return kind;
  }

  toLocaleTarget(input: unknown): EmailLocaleTarget {
    const data = this.record(input);
    return {
      to: this.required(data, 'to'),
      userId: this.optional(data, 'userId'),
      locale: this.optional(data, 'locale'),
    };
  }

  toEmail(kind: EmailKind, input: unknown, t: LocalizedFormatter): EmailContent {
    const data = this.record(input);
    switch (kind) {
      case 'password-reset':
        return this.letter(t, 'passwordReset', this.required(data, 'url'));
      case 'email-verification':
        return this.letter(t, 'emailVerification', this.required(data, 'url'), {
          name: this.required(data, 'name'),
        });
      case 'guardian-note':
        return this.guardianNote(t, data);
    }
  }

  private letter(
    t: LocalizedFormatter,
    copy: 'passwordReset' | 'emailVerification',
    url: string,
    vars: Record<string, string> = {},
  ): EmailContent {
    const say = (part: string) => t.t(`emails.${copy}.${part}`, vars);
    return {
      ...this.frame(t),
      subject: say('subject'),
      preview: say('preview'),
      heading: say('heading'),
      body: say('body'),
      link: this.link(t, url, say('action'), say('helper')),
      closing: say('closing'),
      footer: t.t('emails.common.footer'),
    };
  }

  private guardianNote(t: LocalizedFormatter, data: Record<string, unknown>): EmailContent {
    const heading = this.required(data, 'title');
    const body = this.required(data, 'body');
    const url = this.optional(data, 'url');
    const note = { ...this.frame(t), subject: heading, preview: body, heading, body };
    if (!url) return { ...note, footer: t.t('emails.guardianNote.lastFooter') };
    return {
      ...note,
      link: this.link(
        t,
        url,
        this.required(data, 'action'),
        this.optional(data, 'helper') ?? undefined,
      ),
      closing: t.t('emails.guardianNote.closing'),
      footer: t.t('emails.guardianNote.footer'),
    };
  }

  private frame(t: LocalizedFormatter) {
    return {
      locale: t.locale,
      sender: t.t('emails.common.brandName'),
      pictureUrl: new URL('/characters/dopaminita-icon-192.png', this.webUrl).href,
    };
  }

  private link(t: LocalizedFormatter, url: string, label: string, helper?: string) {
    return { url, label, helper, fallback: t.t('emails.common.pasteLink') };
  }

  private record(input: unknown): Record<string, unknown> {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new Error('Email job data must be an object');
    }
    return input as Record<string, unknown>;
  }

  private required(data: Record<string, unknown>, key: string): string {
    const value = this.optional(data, key);
    if (!value) throw new Error(`Email job is missing ${key}`);
    return value;
  }

  private optional(data: Record<string, unknown>, key: string): string | null {
    const value = data[key];
    return typeof value === 'string' && value.length > 0 ? value : null;
  }
}
