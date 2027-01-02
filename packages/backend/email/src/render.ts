import { render } from '@react-email/render';
import * as React from 'react';
import type {
  EmailVerificationEmailParams,
  GuardianNoteEmailParams,
  PasswordResetEmailParams,
  WelcomeEmailParams,
} from './email.service';
import { EmailVerificationEmail } from './templates/email-verification';
import { GuardianNoteEmail } from './templates/guardian-note';
import { PasswordResetEmail } from './templates/password-reset';
import { WelcomeEmail } from './templates/welcome';

export async function renderPasswordResetEmail(params: PasswordResetEmailParams): Promise<string> {
  return render(React.createElement(PasswordResetEmail, params));
}

export async function renderEmailVerificationEmail(
  params: EmailVerificationEmailParams,
): Promise<string> {
  return render(React.createElement(EmailVerificationEmail, params));
}

export async function renderWelcomeEmail(params: WelcomeEmailParams): Promise<string> {
  return render(React.createElement(WelcomeEmail, params));
}

export async function renderGuardianNoteEmail(params: GuardianNoteEmailParams): Promise<string> {
  return render(React.createElement(GuardianNoteEmail, params));
}
