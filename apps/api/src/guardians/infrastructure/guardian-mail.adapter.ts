import { briefly } from '@dopaminita/backend-ddd';
import { QUEUE_NAMES } from '@dopaminita/shared';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { GuardianMailPort, GuardianNote } from './guardian-mail.port';

/** Leaves the note with the email queue, whose worker writes and sends it. */
@Injectable()
export class GuardianMailAdapter implements GuardianMailPort {
  constructor(@InjectQueue(QUEUE_NAMES.EMAIL) private readonly queue: Queue) {}

  async send(note: GuardianNote): Promise<void> {
    await briefly(this.queue.add('guardian-note', note));
  }
}
