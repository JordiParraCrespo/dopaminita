import type { Locale } from '@dopaminita/shared';

/** A note to a guardian, in finished words, with one thing to open. */
export interface GuardianNote {
  to: string;
  locale: Locale;
  title: string;
  body: string;
  action: string;
  url: string;
}

export interface GuardianMailPort {
  send(note: GuardianNote): Promise<void>;
}
