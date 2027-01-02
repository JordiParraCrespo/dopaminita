import type { PushTarget } from '../../guardians/domain/guardian-device.types';
import type { Note } from '../domain/note.types';

/** `gone`: the browser will never take another one. `failed`: it may later. */
export type PushOutcome = 'sent' | 'gone' | 'failed';

export interface PushSenderPort {
  send(target: PushTarget, note: Note): Promise<PushOutcome>;
}
