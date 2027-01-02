import { QUEUE_NAMES } from '@dopaminita/shared';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
  providers: [
    EmailProcessor,
    {
      provide: EmailJobMapper,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new EmailJobMapper(config.getOrThrow('app.frontendUrl')),
    },
  ],
  exports: [BullModule],
})
export class QueueModule {}
