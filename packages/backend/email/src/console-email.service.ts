import { Injectable, Logger } from '@nestjs/common';
import { type EmailContent, type EmailKind, EmailService } from './email.service';

@Injectable()
export class ConsoleEmailService extends EmailService {
  private readonly logger = new Logger(ConsoleEmailService.name);

  async send(kind: EmailKind, to: string, { locale, link }: EmailContent): Promise<void> {
    const name = kind.replace('-', ' ').toUpperCase();
    this.logger.log(`[${name}] To: ${to} | Locale: ${locale} | URL: ${link?.url ?? '-'}`);
  }
}
