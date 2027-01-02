import {
  type EmailContent,
  type EmailKind,
  EmailService,
  renderEmail,
} from '@dopaminita/backend-email';
import { Injectable, Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class ResendEmailService extends EmailService {
  private readonly logger = new Logger(ResendEmailService.name);
  private readonly resend: Resend;

  constructor(private readonly configService: ConfigService) {
    super();
    this.resend = new Resend(this.configService.get('resend.apiKey'));
  }

  /**
   * `resend.emails.send()` resolves with `{ data, error }` instead of throwing,
   * so a failure (misconfigured sender domain, rate limit, invalid recipient)
   * would otherwise be silently swallowed, and the queue would count it as sent.
   */
  async send(_kind: EmailKind, to: string, email: EmailContent): Promise<void> {
    const { data, error } = await this.resend.emails.send({
      from: this.configService.getOrThrow<string>('email.from'),
      to,
      subject: email.subject,
      ...(await renderEmail(email)),
    });

    // Neither line names the recipient or the subject, and a refusal is told by
    // its code, in the log and on the queue: Resend's own words quote the
    // address they refuse.
    if (error) {
      this.logger.error({
        message: 'Resend failed to send an email',
        code: error.name,
        status: error.statusCode,
      });
      throw new Error(`Resend failed to send an email: ${error.name}`);
    }

    this.logger.debug({ message: 'Resend sent an email', emailId: data?.id });
  }
}
