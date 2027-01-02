/** Sends one notification to one browser (`PushSenderPort`). */
export const PUSH_SENDER = Symbol('PUSH_SENDER');
/** Keeps a guardian's note until it is delivered (`NoteQueuePort`). */
export const NOTE_QUEUE = Symbol('NOTE_QUEUE');
/** Tells the guardians of a deleted account that it is gone (`FarewellPort`). */
export const FAREWELL = Symbol('FAREWELL');
