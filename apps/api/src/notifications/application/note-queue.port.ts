import type { Note } from '../domain/note.types';

export interface NoteQueuePort {
  /** `key` names the note: adding it twice sends it once. */
  add(key: string, guardianId: string, note: Note): Promise<void>;
}
