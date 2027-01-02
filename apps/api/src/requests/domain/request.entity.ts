import { randomUUID } from 'node:crypto';
import {
  AggregateRoot,
  ArgumentInvalidException,
  type CreateEntityProps,
} from '@dopaminita/backend-ddd';
import {
  type BlockService,
  type GuardianCharacter,
  LOCK_LIMITS,
  type RequestKind,
  type RequestSource,
  type RequestStatus,
} from '@dopaminita/shared';
import { type RequestMove, RequestMovedDomainEvent } from './events/request-moved.domain-event';
import { pinEnd } from './pin.factory';

/** What was asked for, as it was called then. */
export interface RequestedBlock {
  id: string;
  name: string;
  service: BlockService;
}

export interface Answer {
  guardianId: string;
  answer: 'yes' | 'no';
  message: string;
  /** A keyed digest. The PIN itself is only ever on the guardian's screen. */
  pinHash: string | null;
  pinExpiresAt: Date | null;
  answeredAt: Date;
}

export interface RequestProps {
  ownerId: string;
  kind: RequestKind;
  blocks: RequestedBlock[];
  minutes: number;
  reason: string;
  source: RequestSource;
  status: RequestStatus;
  /** From then on it opens without a PIN, if nobody said no. */
  aloneAt: Date;
  openedAt: Date | null;
  openedBy: 'pin' | 'wait' | null;
  endsAt: Date | null;
  closedAt: Date | null;
  nudgedAt: Date | null;
  wrongPins: number;
  answers: Answer[];
}

export interface AskProps {
  ownerId: string;
  kind: RequestKind;
  blocks: RequestedBlock[];
  minutes: number;
  reason: string;
  source: RequestSource;
}

export interface AnsweringGuardian {
  id: string;
  name: string;
  character: GuardianCharacter;
}

export type PinOutcome =
  | { result: 'opened' }
  | { result: 'wrong'; attemptsLeft: number }
  /** No PIN is good: none was given, it ran out, or too many guesses burned it. */
  | { result: 'no-pin' };

const MINUTE = 60_000;

/**
 * One time of asking. It waits until a guardian's PIN opens it, every guardian
 * says no, the person takes it back, or a day passes without an answer.
 */
export class RequestEntity extends AggregateRoot<RequestProps> {
  static create(create: CreateEntityProps<RequestProps>): RequestEntity {
    return new RequestEntity(create);
  }

  static ask(ask: AskProps, now: Date): RequestEntity {
    const request = new RequestEntity({
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      props: {
        ...ask,
        minutes: ask.kind === 'change' ? LOCK_LIMITS.CHANGE_MINUTES : ask.minutes,
        status: 'waiting',
        aloneAt: new Date(now.getTime() + LOCK_LIMITS.ALONE_AFTER_HOURS * 60 * MINUTE),
        openedAt: null,
        openedBy: null,
        endsAt: null,
        closedAt: null,
        nudgedAt: null,
        wrongPins: 0,
        answers: [],
      },
    });
    request.raise('created', 'the guardians have to be asked');
    return request;
  }

  get ownerId(): string {
    return this.props.ownerId;
  }

  get kind(): RequestKind {
    return this.props.kind;
  }

  get status(): RequestStatus {
    return this.props.status;
  }

  get isWaiting(): boolean {
    return this.props.status === 'waiting';
  }

  get blocks(): readonly RequestedBlock[] {
    return this.props.blocks;
  }

  get answers(): readonly Answer[] {
    return this.props.answers;
  }

  /** Until when what was asked for is open; null when it is not open now. */
  openUntil(now: Date): Date | null {
    const { status, endsAt, closedAt } = this.props;
    return status === 'opened' && endsAt && endsAt > now && !closedAt ? endsAt : null;
  }

  /**
   * When it opens without a PIN because nobody answered; null once somebody
   * said no, which is an answer.
   */
  get aloneAt(): Date | null {
    const refused = this.props.answers.some(({ answer }) => answer === 'no');
    return this.isWaiting && !refused ? this.props.aloneAt : null;
  }

  hasLivePin(now: Date): boolean {
    return this.props.answers.some((answer) => isLive(answer, now));
  }

  /** A guardian says yes and gets a PIN. Asking again replaces the PIN they had. */
  approve(guardian: AnsweringGuardian, pinHash: string, now: Date): boolean {
    if (!this.isWaiting) return false;
    const repeated = this.answerOf(guardian.id)?.answer === 'yes';
    this.answer({
      guardianId: guardian.id,
      answer: 'yes',
      message: '',
      pinHash,
      pinExpiresAt: pinEnd(now),
      answeredAt: now,
    });
    this.props.wrongPins = 0;
    this.setUpdatedAt(now);
    if (!repeated) this.raise('approved', 'the activity list shows who said yes', { guardian });
    return true;
  }

  /**
   * A guardian says no, which takes back the PIN they gave. The request ends
   * once all of `guardianIds`, the guardians there are, have said no: one no
   * leaves the others free to say yes.
   */
  decline(
    guardian: AnsweringGuardian,
    message: string,
    guardianIds: readonly string[],
    now: Date,
  ): boolean {
    if (!this.isWaiting) return false;
    this.answer({
      guardianId: guardian.id,
      answer: 'no',
      message,
      pinHash: null,
      pinExpiresAt: null,
      answeredAt: now,
    });
    if (guardianIds.every((id) => this.answerOf(id)?.answer === 'no')) {
      this.props.status = 'declined';
    }
    this.setUpdatedAt(now);
    this.raise('declined', 'the activity list shows who said no', { guardian, message });
    return true;
  }

  /**
   * Opens with the PIN one of the guardians gave. `matches` compares it with
   * an answer's digest. Too many wrong guesses burn every PIN of the request.
   */
  tryPin(
    matches: (answer: Answer) => boolean,
    find: (guardianId: string) => AnsweringGuardian | undefined,
    now: Date,
  ): PinOutcome {
    const live = this.props.answers.filter((answer) => isLive(answer, now));
    if (!this.isWaiting || !live.length) return { result: 'no-pin' };
    const right = live.find(matches);
    if (right) {
      this.open('pin', now, find(right.guardianId));
      return { result: 'opened' };
    }
    this.props.wrongPins += 1;
    this.setUpdatedAt(now);
    const attemptsLeft = LOCK_LIMITS.PIN_ATTEMPTS - this.props.wrongPins;
    if (attemptsLeft > 0) return { result: 'wrong', attemptsLeft };
    for (const answer of this.props.answers) {
      answer.pinHash = null;
      answer.pinExpiresAt = null;
    }
    this.props.wrongPins = 0;
    return { result: 'wrong', attemptsLeft: 0 };
  }

  /** Opens without a PIN, a day after asking. Answers whether it was time. */
  openAlone(now: Date): boolean {
    if (!this.aloneAt || now < this.aloneAt) return false;
    this.open('wait', now);
    return true;
  }

  /** Locks it again before its time is up. */
  close(now: Date): boolean {
    if (!this.openUntil(now)) return false;
    this.props.closedAt = now;
    this.setUpdatedAt(now);
    this.raise('closed', 'the activity list shows that it was locked early');
    return true;
  }

  cancel(now: Date): boolean {
    if (!this.isWaiting) return false;
    this.props.status = 'cancelled';
    this.setUpdatedAt(now);
    this.raise('cancelled', 'the guardians should not answer something nobody waits for');
    return true;
  }

  /** When the guardians may be reminded again; null when they may be now. */
  nextNudgeAt(now: Date): Date | null {
    const last = this.props.nudgedAt ?? this.createdAt;
    const next = new Date(last.getTime() + LOCK_LIMITS.NUDGE_MINUTES * MINUTE);
    return next > now ? next : null;
  }

  nudge(now: Date): boolean {
    if (!this.isWaiting || this.nextNudgeAt(now)) return false;
    this.props.nudgedAt = now;
    this.setUpdatedAt(now);
    this.raise('nudged', 'the guardians have to be reminded');
    return true;
  }

  private open(by: 'pin' | 'wait', now: Date, guardian?: AnsweringGuardian): void {
    this.props.status = 'opened';
    this.props.openedAt = now;
    this.props.openedBy = by;
    this.props.endsAt = new Date(now.getTime() + this.props.minutes * MINUTE);
    this.setUpdatedAt(now);
    this.raise(
      by === 'pin' ? 'opened' : 'opened-alone',
      'the other guardians have to know that it is open',
      { guardian },
    );
  }

  private answerOf(guardianId: string): Answer | undefined {
    return this.props.answers.find((answer) => answer.guardianId === guardianId);
  }

  private answer(answer: Answer): void {
    this.props.answers = [
      ...this.props.answers.filter(({ guardianId }) => guardianId !== answer.guardianId),
      answer,
    ];
  }

  private raise(
    move: RequestMove,
    reason: string,
    { guardian, message = '' }: { guardian?: AnsweringGuardian; message?: string } = {},
  ): void {
    this.addEvent(
      new RequestMovedDomainEvent({
        aggregateId: this.id,
        ownerId: this.props.ownerId,
        move,
        kind: this.props.kind,
        blocks: this.props.blocks.map(({ name }) => name),
        minutes: this.props.minutes,
        asked: this.props.reason,
        guardianId: guardian?.id ?? null,
        guardianName: guardian?.name ?? null,
        guardianCharacter: guardian?.character ?? null,
        message,
        answeredBy: this.props.answers.map(({ guardianId }) => guardianId),
        reason,
      }),
    );
  }

  public validate(): void {
    if (this.props.kind === 'open' && !this.props.blocks.length) {
      throw new ArgumentInvalidException('A request to open names something to open');
    }
  }
}

function isLive({ pinHash, pinExpiresAt }: Answer, now: Date): boolean {
  return pinHash !== null && pinExpiresAt !== null && pinExpiresAt > now;
}
