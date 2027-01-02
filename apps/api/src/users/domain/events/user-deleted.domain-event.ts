import { DomainEvent } from '@dopaminita/backend-ddd';

/** An account is gone. It says whose by the id alone: nothing else of it may outlive it. */
export class UserDeletedDomainEvent extends DomainEvent {}
