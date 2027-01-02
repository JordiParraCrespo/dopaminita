import type {
  BlockService,
  DeviceKind,
  GuardianCharacter,
  RequestKind,
  RequestSource,
  RequestStatus,
} from '@dopaminita/shared/constants/lock';

/** Something the owner put out of reach: a known service, or sites of their own. */
export class BlockEntity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly service: BlockService,
    /** Each covers its subdomains. */
    public readonly domains: readonly string[],
    /** Whether apps were chosen for it on the iPhone. */
    public readonly onPhone: boolean,
    public readonly openUntil: Date | null,
    /** The request that keeps it open: closing that one locks it again. */
    public readonly openRequestId: string | null,
  ) {}

  isOpen(now: Date): boolean {
    return this.openUntil !== null && this.openUntil > now;
  }
}

/** One browser a guardian answers from. */
export class GuardianBrowserEntity {
  constructor(
    public readonly label: string,
    public readonly lastSeenAt: Date,
  ) {}
}

/** A friend who holds a key, as the owner sees them. */
export class GuardianEntity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly character: GuardianCharacter,
    public readonly joinedAt: Date | null,
    public readonly inviteExpiresAt: Date | null,
    /** How a request reaches them; null when nothing does unless the owner tells them. */
    public readonly reach: 'push' | 'email' | null,
    public readonly browsers: readonly GuardianBrowserEntity[],
  ) {}

  get hasJoined(): boolean {
    return this.joinedAt !== null;
  }

  hasOpenInvite(now: Date): boolean {
    return this.inviteExpiresAt !== null && this.inviteExpiresAt > now;
  }
}

/** What was asked for, as it was called when it was asked. */
export interface RequestedBlock {
  readonly id: string;
  readonly name: string;
  readonly service: BlockService;
}

export class AnswerEntity {
  constructor(
    public readonly guardianId: string,
    public readonly answer: 'yes' | 'no',
    public readonly message: string,
    public readonly answeredAt: Date,
    public readonly pinUntil: Date | null,
  ) {}

  hasPin(now: Date): boolean {
    return this.pinUntil !== null && this.pinUntil > now;
  }
}

/** One time of asking the guardians. */
export class RequestEntity {
  constructor(
    public readonly id: string,
    public readonly kind: RequestKind,
    public readonly status: RequestStatus,
    /** Empty for a change of the rules. */
    public readonly blocks: readonly RequestedBlock[],
    public readonly minutes: number,
    public readonly reason: string,
    public readonly source: RequestSource,
    public readonly createdAt: Date,
    public readonly answers: readonly AnswerEntity[],
    /** When it opens without a PIN; null once somebody said no, or it is over. */
    public readonly aloneAt: Date | null,
    /** When the guardians may be reminded; null when they may be now. */
    public readonly nextNudgeAt: Date | null,
    public readonly openedAt: Date | null,
    public readonly openedBy: 'pin' | 'wait' | null,
    public readonly openUntil: Date | null,
  ) {}

  get isWaiting(): boolean {
    return this.status === 'waiting';
  }

  isOpen(now: Date): boolean {
    return this.openUntil !== null && this.openUntil > now;
  }

  /** The guardians with a PIN to read out right now. */
  pins(now: Date): AnswerEntity[] {
    return this.isWaiting ? this.answers.filter((answer) => answer.hasPin(now)) : [];
  }

  canOpenAlone(now: Date): boolean {
    return this.isWaiting && this.aloneAt !== null && this.aloneAt <= now;
  }

  canNudge(now: Date): boolean {
    return this.isWaiting && (this.nextNudgeAt === null || this.nextNudgeAt <= now);
  }
}

/** What one request left open, and until when. */
export interface OpenSpell {
  readonly requestId: string;
  readonly blocks: readonly BlockEntity[];
  readonly until: Date;
}

export type DeviceState = 'on' | 'off' | 'quiet' | 'gone';

/** An iPhone or a Chrome that keeps the lock. */
export class DeviceEntity {
  constructor(
    public readonly id: string,
    public readonly kind: DeviceKind,
    public readonly name: string,
    public readonly state: DeviceState,
    public readonly lastSeenAt: Date,
  ) {}
}

/** Everything an owner's screen shows. */
export class LockEntity {
  constructor(
    public readonly ownerId: string,
    /** Whether the guardians hold the keys. Nothing is blocked before. */
    public readonly isOn: boolean,
    public readonly lockedAt: Date | null,
    public readonly changesUntil: Date | null,
    public readonly blocks: readonly BlockEntity[],
    public readonly guardians: readonly GuardianEntity[],
    /** The last one made, whatever became of it. */
    public readonly request: RequestEntity | null,
    public readonly devices: readonly DeviceEntity[],
    /** Milliseconds to add to this device's clock to read the server's. */
    public readonly clockLag: number,
  ) {}

  /** The guardians who accepted, which are the ones who can answer. */
  get holders(): GuardianEntity[] {
    return this.guardians.filter((guardian) => guardian.hasJoined);
  }

  /** What `POST /lock/hand-over` needs before it takes the keys. */
  get canHandOver(): boolean {
    return this.blocks.length > 0 && this.holders.length > 0;
  }

  /** Whether a rule may be loosened: before the keys are handed over, or after a guardian said so. */
  isLoose(now: Date): boolean {
    return !this.isOn || (this.changesUntil !== null && this.changesUntil > now);
  }

  openBlocks(now: Date): BlockEntity[] {
    return this.isOn ? this.blocks.filter((block) => block.isOpen(now)) : [];
  }

  /** What is open, by the request that opened it: each ends, and can be ended, on its own. */
  openSpells(now: Date): OpenSpell[] {
    const spells = new Map<string, { requestId: string; blocks: BlockEntity[]; until: Date }>();
    for (const block of this.openBlocks(now)) {
      const { openRequestId: requestId, openUntil: until } = block;
      if (!requestId || !until) continue;
      const spell = spells.get(requestId);
      if (spell) spell.blocks.push(block);
      else spells.set(requestId, { requestId, blocks: [block], until });
    }
    return [...spells.values()];
  }

  /**
   * The sites to keep shut. One that two blocks cover stays shut until both are
   * open, so it is the locked blocks' sites and not "all but the open ones'".
   */
  lockedDomains(now: Date): string[] {
    if (!this.isOn) return [];
    const locked = this.blocks.filter((block) => !block.isOpen(now));
    return [...new Set(locked.flatMap((block) => block.domains))];
  }

  /** The next moment something changes by itself: an app that locks again, or the rules. */
  nextChange(now: Date): Date | null {
    const ends = [this.changesUntil, ...this.blocks.map(({ openUntil }) => openUntil)];
    const ahead = ends.filter((end): end is Date => end !== null && end > now);
    return ahead.length ? new Date(Math.min(...ahead.map(Number))) : null;
  }
}
