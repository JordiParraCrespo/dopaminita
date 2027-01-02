/** Copy and presentation shared by every transactional email. */
export interface EmailFrameParams {
  /** Resolved recipient locale, used for the document's `lang` attribute. */
  locale: string;
  subject: string;
  preview: string;
  brandName: string;
  footer: string;
}

/** A transactional email whose primary purpose is opening one secure link. */
export interface ActionEmailParams extends EmailFrameParams {
  heading: string;
  body: string;
  actionLabel: string;
  url: string;
  helperText: string;
  fallbackLabel: string;
  closingText: string;
  recipientEmail?: string;
}

export type PasswordResetEmailParams = ActionEmailParams;
export type EmailVerificationEmailParams = ActionEmailParams;
/** Something a guardian has to know, with their page one tap away while they have one. */
export type GuardianNoteEmailParams = Omit<ActionEmailParams, 'url'> & { url?: string };

export interface WelcomeEmailParams extends EmailFrameParams {
  eyebrow: string;
  heading: string;
  greeting: string;
  body: string;
  supportText: string;
  signoff: string;
}

export abstract class EmailService {
  abstract sendPasswordReset(to: string, params: PasswordResetEmailParams): Promise<void>;
  abstract sendEmailVerification(to: string, params: EmailVerificationEmailParams): Promise<void>;
  abstract sendWelcome(to: string, params: WelcomeEmailParams): Promise<void>;
  abstract sendGuardianNote(to: string, params: GuardianNoteEmailParams): Promise<void>;
}
