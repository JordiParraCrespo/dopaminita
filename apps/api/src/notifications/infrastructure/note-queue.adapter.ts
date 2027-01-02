import { jobId } from '@dopaminita/backend-queue';
import { QUEUE_NAMES } from '@dopaminita/shared';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { NoteQueuePort } from '../application/note-queue.port';
import type { Note } from '../domain/note.types';

export interface NoteJob {
  guardianId: string;
  note: Note;
}

@Injectable()
export class NoteQueueAdapter implements NoteQueuePort {
  constructor(@InjectQueue(QUEUE_NAMES.NOTES) private readonly queue: Queue<NoteJob>) {}

  async add(key: string, guardianId: string, note: Note): Promise<void> {
    await this.queue.add('note', { guardianId, note }, { jobId: jobId(key, guardianId) });
  }
}
