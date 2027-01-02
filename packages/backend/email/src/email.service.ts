/** What an email is for. Each is also the name of its job in the queue. */
export const EMAIL_KINDS = ['password-reset', 'email-verification', 'guardian-note'] as const;

export type EmailKind = (typeof EMAIL_KINDS)[number];

/** An email in finished words, in the language of whoever reads it. */
export interface EmailContent {
  locale: string;
  subject: string;
  /** What an inbox shows next to the subject. */
  preview: string;
  /** Who is speaking, and their picture. */
  sender: string;
  pictureUrl: string;
  heading: string;
  body: string;
  /** Left out when there is nowhere left to go. */
  link?: EmailLink;
  closing?: string;
  footer: string;
}

export interface EmailLink {
  url: string;
  label: string;
  /** How long it works, or where to open it. */
  helper?: string;
  /** Comes before the address itself, for whoever cannot press the button. */
  fallback: string;
}

export abstract class EmailService {
  abstract send(kind: EmailKind, to: string, email: EmailContent): Promise<void>;
}
