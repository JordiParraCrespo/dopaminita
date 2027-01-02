import type {
  BlockService,
  DeviceKind,
  GuardianCharacter,
  RequestKind,
} from '@dopaminita/shared/constants/lock';

/*
 * What the lock's cards need to be told. The dashboard hands them its entities
 * and the extension what its service worker keeps, which both have these.
 */

export interface ThingView {
  readonly id: string;
  readonly name: string;
  readonly service: BlockService;
}

/** A blocked thing with what it covers, and until when it is open. */
export interface BlockView extends ThingView {
  readonly domains: readonly string[];
  /** Whether apps were chosen for it on the iPhone. */
  readonly onPhone: boolean;
  readonly openUntil: Date | null;
}

export interface DeviceView {
  readonly id: string;
  readonly kind: DeviceKind;
  readonly name: string;
  readonly state: 'on' | 'off' | 'quiet' | 'gone';
  readonly lastSeenAt: Date;
}

export interface HolderView {
  readonly id: string;
  readonly name: string;
  readonly character: GuardianCharacter;
  /** How a request reaches them by itself; null when nothing does. */
  readonly reach: 'push' | 'email' | null;
}

export interface AnswerView {
  readonly guardianId: string;
  readonly answer: 'yes' | 'no';
  readonly message: string;
  readonly pinUntil: Date | null;
}

export interface RequestView {
  readonly id: string;
  readonly kind: RequestKind;
  readonly blocks: readonly ThingView[];
  readonly minutes: number;
  readonly answers: readonly AnswerView[];
  readonly aloneAt: Date | null;
  readonly nextNudgeAt: Date | null;
}
