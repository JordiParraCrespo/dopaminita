import type { Note, NoteReader } from '../domain/note.types';

export interface NoteQueuePort {
  /**
   * `key` names the note: adding it twice sends it once. `reader` is where it
   * goes when the guardian will be gone by then.
   */
  add(key: string, guardianId: string, note: Note, reader?: NoteReader): Promise<void>;
}
