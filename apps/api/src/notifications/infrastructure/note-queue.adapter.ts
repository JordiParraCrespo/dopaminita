import { once } from '@dopaminita/backend-queue';
import { QUEUE_NAMES } from '@dopaminita/shared';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { NoteQueuePort } from '../application/note-queue.port';
import type { Note, NoteReader } from '../domain/note.types';

export const NOTE_JOB = 'note';

export type NoteJob = {
  guardianId: string;
  note: Note;
  /** Where it goes when the guardian will be gone by then. */
  reader?: NoteReader;
};

@Injectable()
export class NoteQueueAdapter implements NoteQueuePort {
  constructor(@InjectQueue(QUEUE_NAMES.NOTES) private readonly queue: Queue<NoteJob>) {}

  async add(key: string, guardianId: string, note: Note): Promise<void> {
    await this.queue.add(NOTE_JOB, { guardianId, note }, once(`${key}-${guardianId}`));
  }
}
