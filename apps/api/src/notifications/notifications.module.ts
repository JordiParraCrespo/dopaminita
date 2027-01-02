import { Module } from '@nestjs/common';
import { GuardiansModule } from '../guardians/guardians.module';
import { LocksModule } from '../locks/locks.module';
import { QueueModule } from '../queue/queue.module';
import { UsersModule } from '../users/user.module';
import { TellGuardiansDomainEventHandler } from './application/event-handlers/tell-guardians.domain-event-handler';
import { NoteQueueAdapter } from './infrastructure/note-queue.adapter';
import { NotesProcessor } from './infrastructure/notes.processor';
import { WebPushAdapter } from './infrastructure/web-push.adapter';
import { NOTE_QUEUE, PUSH_SENDER } from './notifications.di-tokens';

/** Telling the guardians: a browser notification, or an email when there is none. */
@Module({
  imports: [LocksModule, GuardiansModule, UsersModule, QueueModule],
  providers: [
    TellGuardiansDomainEventHandler,
    NotesProcessor,
    { provide: PUSH_SENDER, useClass: WebPushAdapter },
    { provide: NOTE_QUEUE, useClass: NoteQueueAdapter },
  ],
})
export class NotificationsModule {}
