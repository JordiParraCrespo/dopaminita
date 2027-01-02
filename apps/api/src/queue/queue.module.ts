import { QUEUE_NAMES } from '@dopaminita/shared';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { EMAIL_JOB_OPTIONS, NOTE_JOB_OPTIONS } from '../config/queue-options.config';
import { ProfileModule } from '../profile/profile.module';
import { EmailJobMapper } from './email-job.mapper';
import { EmailProcessor } from './infrastructure/email.processor';

@Module({
  imports: [
    // `LocaleResolver`: the email worker writes in the recipient's saved language.
    ProfileModule,
    BullModule.registerQueue({ name: QUEUE_NAMES.EMAIL, defaultJobOptions: EMAIL_JOB_OPTIONS }),
    BullModule.registerQueue({ name: QUEUE_NAMES.DEVICES }),
    BullModule.registerQueue({ name: QUEUE_NAMES.NOTES, defaultJobOptions: NOTE_JOB_OPTIONS }),
  ],
  providers: [EmailProcessor, EmailJobMapper],
  exports: [BullModule],
})
export class QueueModule {}
