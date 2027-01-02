import type { GuardianCharacter, GuardianLocale } from '@dopaminita/shared/constants/lock';
import type { ActivityEntity } from '../locks/activity.entity';
import type { BlockEntity, DeviceEntity, RequestEntity } from '../locks/lock.entity';

/** A guardian as the others see them. */
export interface GuardianFace {
  readonly id: string;
  readonly name: string;
  readonly character: GuardianCharacter;
}

/** The guardian whose page this is. */
export interface OwnGuardian extends GuardianFace {
  readonly locale: GuardianLocale;
  readonly email: string | null;
  /** Whether the browser this is open in gets notifications. */
  readonly hasPush: boolean;
}

/** Everything a guardian's page shows. */
export class GuardianshipEntity {
  constructor(
    public readonly guardian: OwnGuardian,
    public readonly ownerName: string,
    public readonly isOn: boolean,
    public readonly lockedAt: Date | null,
    public readonly changesUntil: Date | null,
    public readonly blocks: readonly BlockEntity[],
    public readonly request: RequestEntity | null,
    public readonly guardians: readonly GuardianFace[],
    public readonly devices: readonly DeviceEntity[],
    public readonly activity: readonly ActivityEntity[],
    /** What a browser needs to sign up for notifications; null when the server sends none. */
    public readonly pushKey: string | null,
    /** Milliseconds to add to this device's clock to read the server's. */
    public readonly clockLag: number,
  ) {}

  /** The request that waits for an answer, this guardian's or another's. */
  get waiting(): RequestEntity | null {
    return this.request?.isWaiting ? this.request : null;
  }

  /** What this guardian said to the request that is waiting. */
  get ownAnswer(): 'yes' | 'no' | null {
    const own = this.waiting?.answers.find(({ guardianId }) => guardianId === this.guardian.id);
    return own?.answer ?? null;
  }
}

/** What an invitation says before it is accepted. */
export interface InvitePreview {
  readonly ownerName: string;
  readonly name: string;
  readonly character: GuardianCharacter;
  readonly expiresAt: Date;
}

/** Shown once, to the guardian alone. */
export interface GivenPin {
  readonly pin: string;
  readonly expiresAt: Date;
}

/**
 * What puts a guardian's page on a Home Screen (https://www.w3.org/TR/appmanifest/),
 * as far as anybody here looks into it. Whoever reads `start_url` is let in.
 */
export interface HomeScreenManifest {
  readonly id: string;
  readonly start_url: string;
  readonly scope: string;
  readonly icons: readonly { readonly src: string }[];
}
