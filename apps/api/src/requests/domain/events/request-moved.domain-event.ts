import { DomainEvent, type DomainEventProps } from '@dopaminita/backend-ddd';
import type { GuardianCharacter, RequestKind } from '@dopaminita/shared';

export type RequestMove =
  | 'created'
  | 'nudged'
  | 'approved'
  | 'declined'
  | 'opened'
  | 'opened-alone'
  | 'closed'
  | 'cancelled';

/** One step in the life of a request, with all a listener needs to tell it. */
export class RequestMovedDomainEvent extends DomainEvent {
  readonly ownerId: string;
  readonly move: RequestMove;
  readonly kind: RequestKind;
  readonly blocks: readonly string[];
  readonly minutes: number;
  readonly asked: string;
  /** Who answered, or whose PIN opened it. */
  readonly guardianId: string | null;
  readonly guardianName: string | null;
  readonly guardianCharacter: GuardianCharacter | null;
  readonly message: string;
  /** The guardians who have said something by now, whatever it was. */
  readonly answeredBy: readonly string[];

  constructor(props: DomainEventProps<RequestMovedDomainEvent>) {
    super(props);
    this.ownerId = props.ownerId;
    this.move = props.move;
    this.kind = props.kind;
    this.blocks = props.blocks;
    this.minutes = props.minutes;
    this.asked = props.asked;
    this.guardianId = props.guardianId;
    this.guardianName = props.guardianName;
    this.guardianCharacter = props.guardianCharacter;
    this.message = props.message;
    this.answeredBy = props.answeredBy;
  }
}
