import { I18nService } from '@dopaminita/backend-i18n';
import { QUEUE_NAMES } from '@dopaminita/shared';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import type { GuardianRepositoryPort } from '../../guardians/database/guardian.repository.port';
import type { GuardianDeviceRepositoryPort } from '../../guardians/database/guardian-device.repository.port';
import type { PushTarget } from '../../guardians/domain/guardian-device.types';
import {
  GUARDIAN_DEVICE_REPOSITORY,
  GUARDIAN_MAIL,
  GUARDIAN_REPOSITORY,
} from '../../guardians/guardians.di-tokens';
import type { GuardianMailPort } from '../../guardians/infrastructure/guardian-mail.port';
import type { PushOutcome, PushSenderPort } from '../application/push-sender.port';
import type { Note, NoteReader } from '../domain/note.types';
import { PUSH_SENDER } from '../notifications.di-tokens';
import type { NoteJob } from './note-queue.adapter';

/**
 * Delivers a note to every browser of a guardian that allows notifications,
 * and by email when none does. It tries again only while no browser took it,
 * so a slow phone never makes the laptop ring twice.
 */
@Processor(QUEUE_NAMES.NOTES, { concurrency: 10 })
export class NotesProcessor extends WorkerHost {
  private readonly logger = new Logger(NotesProcessor.name);

  constructor(
    @Inject(PUSH_SENDER) private readonly push: PushSenderPort,
    @Inject(GUARDIAN_DEVICE_REPOSITORY) private readonly devices: GuardianDeviceRepositoryPort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(GUARDIAN_MAIL) private readonly mail: GuardianMailPort,
    private readonly i18n: I18nService,
  ) {
    super();
  }

  async process(job: Job<NoteJob>): Promise<void> {
    const { guardianId, note, reader } = job.data;
    const targets = reader?.targets ?? (await this.devices.findPushTargets(guardianId));
    const outcomes = await Promise.all(targets.map((target) => this.deliver(target, note)));
    if (outcomes.includes('sent')) return;
    const isLastTry = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);
    if (outcomes.includes('failed') && !isLastTry) throw new Error('No browser took the note');
    await this.write(reader ?? (await this.find(guardianId)), note);
  }

  /** Says once, when the retries are spent, that a guardian was not told: the job is gone by then. */
  @OnWorkerEvent('failed')
  onFailed(job: Job<NoteJob> | undefined, { message }: Error): void {
    if (!job || job.attemptsMade < (job.opts.attempts ?? 1)) return;
    this.logger.error(
      `Note ${job.id} was not delivered after ${job.attemptsMade} attempts: ${message}`,
    );
  }

  private async deliver(target: PushTarget, note: Note): Promise<PushOutcome> {
    const outcome = await this.push.send(target, note);
    if (outcome === 'gone') await this.devices.forgetPush(target.deviceId);
    return outcome;
  }

  private async find(guardianId: string): Promise<Pick<NoteReader, 'email' | 'locale'> | null> {
    return (await this.guardians.findOne(guardianId)).unwrapOr(null as never);
  }

  private async write(
    reader: Pick<NoteReader, 'email' | 'locale'> | null,
    { title, body, url }: Note,
  ): Promise<void> {
    if (!reader?.email) return;
    const { email, locale } = reader;
    const t = this.i18n.for(locale);
    const words = { action: t.t('guardian.notes.action'), helper: t.t('guardian.notes.helper') };
    await this.mail.send({ to: email, locale, title, body, url, ...words });
  }
}
