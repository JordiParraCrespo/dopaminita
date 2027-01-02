import {
  type EmailContent,
  type EmailKind,
  EmailService,
  renderEmail,
} from '@dopaminita/backend-email';
import { Injectable } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class NodemailerEmailService extends EmailService {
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
    await this.transporter.sendMail({
      from: this.configService.getOrThrow<string>('email.from'),
      to,
      subject: email.subject,
      ...(await renderEmail(email)),
    });
  }
}
