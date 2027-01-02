import { EmailService } from '@dopaminita/backend-email';
import { I18nService } from '@dopaminita/backend-i18n';
import { QUEUE_NAMES } from '@dopaminita/shared';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import type { LocaleResolverPort } from '../../profile/application/locale-resolver.port';
import { LOCALE_RESOLVER } from '../../profile/profile.di-tokens';
import { EmailJobMapper } from '../email-job.mapper';

/**
 * Sends the queued transactional mail. A job it cannot send fails, so it is
 * kept with its reason instead of passing for sent, and takes the queue's
 * ordinary retries: during a rollout a newer replica may know a job name this
 * one does not.
 */
@Processor(QUEUE_NAMES.EMAIL)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly i18n: I18nService,
    @Inject(LOCALE_RESOLVER)
    private readonly locales: LocaleResolverPort,
    private readonly mapper: EmailJobMapper,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    this.logger.log(`Processing email job ${job.id}: ${job.name}`);

    const kind = this.mapper.toKind(job.name);
    const { to, userId, locale } = this.mapper.toLocaleTarget(job.data);
    const t = this.i18n.for(await this.locales.resolve(userId, locale));
    await this.emailService.send(kind, to, this.mapper.toEmail(kind, job.data, t));
  }

  /**
   * Says once, when the retries are spent, that an email was never sent. The
   * reason stays on the job: a provider's words may quote the address.
   */
  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined): void {
    if (!job || job.attemptsMade < (job.opts.attempts ?? 1)) return;
    this.logger.error(
      `Email job ${job.id} (${job.name}) was not sent after ${job.attemptsMade} attempts`,
    );
  }
}
