export { ConsoleEmailService } from './console-email.service';
export { type EmailDriver, type EmailDrivers, EmailModule } from './email.module';
export {
  type ActionEmailParams,
  type EmailFrameParams,
  EmailService,
  type EmailVerificationEmailParams,
  type GuardianNoteEmailParams,
  type PasswordResetEmailParams,
  type WelcomeEmailParams,
} from './email.service';
export {
  renderEmailVerificationEmail,
  renderGuardianNoteEmail,
  renderPasswordResetEmail,
  renderWelcomeEmail,
} from './render';
