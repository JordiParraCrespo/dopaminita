import type {
  EmailVerificationEmailParams,
  GuardianNoteEmailParams,
  PasswordResetEmailParams,
  WelcomeEmailParams,
} from '@dopaminita/backend-email';
import type { LocalizedFormatter } from '@dopaminita/backend-i18n';

export interface EmailLocaleTarget {
  to: string;
  /** The recipient's user id, when the producer knows it — resolves their saved locale. */
  userId: string | null;
}

/**
 * Pure queue-payload → email-template mapper.
 *
 * The processor resolves one recipient locale, binds a formatter to it, and
 * hands both to this mapper. Templates therefore receive finished copy and do
 * not depend on Nest, the translation package, or whichever delivery provider
 * happens to be active. Copy lives under `emails.*` in `packages/translations`.
 */
export class EmailJobMapper {
  toLocaleTarget(input: unknown): EmailLocaleTarget {
    const data = this.record(input);
    return { to: this.required(data, 'to'), userId: this.optional(data, 'userId') };
  }

  toPasswordReset(input: unknown, t: LocalizedFormatter): PasswordResetEmailParams {
    const data = this.record(input);
    return {
      ...this.securityFrame(t, 'passwordReset'),
      heading: t.t('emails.passwordReset.heading'),
      body: t.t('emails.passwordReset.body'),
      actionLabel: t.t('emails.passwordReset.action'),
      url: this.required(data, 'url'),
      helperText: t.t('emails.passwordReset.helper'),
      fallbackLabel: t.t('emails.common.pasteLink'),
      closingText: t.t('emails.passwordReset.closing'),
      recipientEmail: this.required(data, 'to'),
    };
  }

  toEmailVerification(input: unknown, t: LocalizedFormatter): EmailVerificationEmailParams {
    const data = this.record(input);
    return {
      ...this.securityFrame(t, 'emailVerification'),
      heading: t.t('emails.emailVerification.heading'),
      body: t.t('emails.emailVerification.body'),
      actionLabel: t.t('emails.emailVerification.action'),
      url: this.required(data, 'url'),
      helperText: t.t('emails.emailVerification.helper'),
      fallbackLabel: t.t('emails.common.pasteLink'),
      closingText: t.t('emails.emailVerification.closing'),
      recipientEmail: this.required(data, 'to'),
    };
  }

  toWelcome(input: unknown, t: LocalizedFormatter): WelcomeEmailParams {
    const data = this.record(input);
    const name = this.required(data, 'name');
    return {
      ...this.frame(t, 'welcome'),
      eyebrow: t.t('emails.welcome.eyebrow'),
      heading: t.t('emails.welcome.heading'),
      greeting: t.t('emails.welcome.greeting', { name }),
      body: t.t('emails.welcome.body'),
      supportText: t.t('emails.welcome.support'),
      signoff: t.t('emails.welcome.signoff'),
    };
  }

  toGuardianNote(input: unknown, t: LocalizedFormatter): GuardianNoteEmailParams {
    const data = this.record(input);
    const title = this.required(data, 'title');
    return {
      locale: t.locale,
      subject: title,
      preview: this.required(data, 'body'),
      brandName: t.t('emails.common.brandName'),
      footer: t.t('emails.guardianNote.footer'),
      heading: title,
      body: this.required(data, 'body'),
      actionLabel: this.required(data, 'action'),
      url: this.optional(data, 'url') ?? undefined,
      helperText: t.t('emails.guardianNote.helper'),
      fallbackLabel: t.t('emails.common.pasteLink'),
      closingText: t.t('emails.guardianNote.closing'),
    };
  }

  /** The language a job asks for itself, when its recipient has no account to ask. */
  toLocale(input: unknown): string | null {
    return this.optional(this.record(input), 'locale');
  }

  private frame(t: LocalizedFormatter, template: 'welcome', vars: Record<string, string> = {}) {
    return {
      locale: t.locale,
      subject: t.t(`emails.${template}.subject`, vars),
      preview: t.t(`emails.${template}.preview`, vars),
      brandName: t.t('emails.common.brandName'),
      footer: t.t('emails.common.footer'),
    };
  }

  private securityFrame(t: LocalizedFormatter, template: 'passwordReset' | 'emailVerification') {
    return {
      locale: t.locale,
      subject: t.t(`emails.${template}.subject`),
      preview: t.t(`emails.${template}.preview`),
      brandName: t.t('emails.common.brandName'),
      footer: `${t.t('emails.common.footer')}\n${t.t(`emails.${template}.footerNote`)}`,
    };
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
