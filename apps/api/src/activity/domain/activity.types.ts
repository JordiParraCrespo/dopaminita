import type { ActivityType, GuardianCharacter, RequestKind } from '@dopaminita/shared';

/** What a line of the activity list needs to read on its own, years later. */
export interface ActivityData {
  requestId?: string;
  kind?: RequestKind;
  /** The names of what was asked for, opened, added or removed. */
  blocks?: readonly string[];
  minutes?: number;
  /** What the person wrote when they asked. */
  reason?: string;
  guardian?: string;
  character?: GuardianCharacter;
  /** What the guardian wrote when they said no. */
  message?: string;
  device?: string;
}

export interface Activity {
  id: string;
  ownerId: string;
  type: ActivityType;
  data: ActivityData;
  createdAt: Date;
}
