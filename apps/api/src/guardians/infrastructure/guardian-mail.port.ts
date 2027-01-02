import type { Locale } from '@dopaminita/shared';

/** A note to a guardian, in finished words. */
export interface GuardianNote {
  to: string;
  locale: Locale;
  title: string;
  body: string;
  action: string;
  /** Left out when there is nothing to open. */
  url?: string;
}

export interface GuardianMailPort {
  send(note: GuardianNote): Promise<void>;
}
