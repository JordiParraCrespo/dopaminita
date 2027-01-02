import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { UserDeletedDomainEvent } from '../../../users/domain/events/user-deleted.domain-event';
import type { FarewellRepositoryPort } from '../../database/farewell.repository.port';
import { FAREWELL_REPOSITORY } from '../../farewell.di-tokens';

/** Whoever deletes the account, its devices have to find out that they may open. */
@Injectable()
export class RememberFarewellDomainEventHandler {
  constructor(@Inject(FAREWELL_REPOSITORY) private readonly farewells: FarewellRepositoryPort) {}

  @OnEvent(UserDeletedDomainEvent.name, { suppressErrors: false })
  async handle({ aggregateId }: UserDeletedDomainEvent): Promise<void> {
    await this.farewells.remember(aggregateId);
  }
}
