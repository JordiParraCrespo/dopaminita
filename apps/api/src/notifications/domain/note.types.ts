import type { Locale } from '@dopaminita/shared';
import type { PushTarget } from '../../guardians/domain/guardian-device.types';

/** Where a guardian is told things: for a note that outlives what the database knows about them. */
export interface NoteReader {
  locale: Locale;
  email: string | null;
  targets: PushTarget[];
}

/** A notification in finished words. */
export interface Note {
  title: string;
  body: string;
  /** What opens when it is tapped. Left out when nothing does. */
  url?: string;
  /** Two notes with one tag are one notification: the later replaces the earlier. */
  tag: string;
}
