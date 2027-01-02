import {
  type EmailContent,
  type EmailKind,
  EmailService,
  renderEmail,
} from '@dopaminita/backend-email';
import { Injectable, Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { SMTPError } from 'nodemailer/lib/smtp-connection';

@Injectable()
export class NodemailerEmailService extends EmailService {
  private readonly logger = new Logger(NodemailerEmailService.name);
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly configService: ConfigService) {
    super();
    const port = this.configService.get<number>('smtp.port');
    const user = this.configService.get<string>('smtp.user');
    const pass = this.configService.get<string>('smtp.pass');
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('smtp.host'),
      port,
      // 465 speaks TLS from the first byte; other ports upgrade with STARTTLS
      // when the server offers it.
      secure: port === 465,
      // A relay that trusts the sender's network takes no credentials, and
      // blank ones would make nodemailer try to log in anyway.
      ...(user && pass ? { auth: { user, pass } } : {}),
    });
  }

  async send(_kind: EmailKind, to: string, email: EmailContent): Promise<void> {
    const message = {
      from: this.configService.getOrThrow<string>('email.from'),
      to,
      subject: email.subject,
      ...(await renderEmail(email)),
    };
    try {
      await this.transporter.sendMail(message);
    } catch (error) {
      const { code, command, message, response, responseCode } = error as SMTPError;
      // What a mail server answers may quote the address it refuses, and both
      // the log and the queue keep the reason: of an answer, only the codes.
      const reason = response ? `${code} ${responseCode}` : message;
      this.logger.error({ message: 'The mail server did not take an email', command, reason });
      throw new Error(`The mail server did not take an email: ${reason}`);
    }
  }
}
