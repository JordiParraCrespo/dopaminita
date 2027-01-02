import type {
  ActivityType,
  GuardianCharacter,
  RequestKind,
} from '@dopaminita/shared/constants/lock';

/** Which of these a line has depends on its type. */
export interface ActivityData {
  readonly requestId?: string;
  readonly kind?: RequestKind;
  readonly blocks?: readonly string[];
  readonly minutes?: number;
  readonly reason?: string;
  readonly guardian?: string;
  readonly character?: GuardianCharacter;
  readonly message?: string;
  readonly device?: string;
}

/** Something that happened to a lock. */
export class ActivityEntity {
  constructor(
    public readonly id: string,
    public readonly type: ActivityType,
    public readonly data: ActivityData,
    public readonly createdAt: Date,
  ) {}
}

/** One page of the story, newest first. */
export interface ActivityPage {
  readonly items: readonly ActivityEntity[];
  /** Asks for the page before this one; null on the first thing that ever happened. */
  readonly before: string | null;
}
