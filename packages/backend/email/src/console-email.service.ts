import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type EmailContent, type EmailKind, EmailService } from './email.service';

@Injectable()
export class ConsoleEmailService extends EmailService {
  private readonly logger = new Logger(ConsoleEmailService.name);

  constructor(private readonly configService: ConfigService) {
    super();
  }

  async send(kind: EmailKind, to: string, { locale, link }: EmailContent): Promise<void> {
    const name = kind.replace('-', ' ').toUpperCase();
    // Whoever reads the log of a server may be who the lock is for, and a
    // guardian's new link would let them give themselves the PIN.
    if (this.configService.get<string>('app.nodeEnv') === 'production') {
      this.logger.warn(`[${name}] Not sent: EMAIL_PROVIDER names nobody who delivers`);
      return;
    }
    this.logger.log(`[${name}] To: ${to} | Locale: ${locale} | URL: ${link?.url ?? '-'}`);
  }
}
