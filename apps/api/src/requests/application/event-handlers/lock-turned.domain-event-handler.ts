import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { LockTurnedDomainEvent } from '../../../locks/domain/events/lock-turned.domain-event';
import type { RequestRepositoryPort } from '../../database/request.repository.port';
import { REQUEST_REPOSITORY } from '../../requests.di-tokens';

/** With the lock off there is nothing to open, so nobody has to answer any more. */
@Injectable()
export class LockTurnedDomainEventHandler {
  constructor(@Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort) {}

  @OnEvent(LockTurnedDomainEvent.name, { suppressErrors: false })
  async handle({ ownerId, on }: LockTurnedDomainEvent): Promise<void> {
    if (on) return;
    const waiting = await this.requests.findWaiting(ownerId);
    if (!waiting) return;
    await this.requests.edit({ id: waiting.id, ownerId }, (request) => {
      request.cancel(new Date());
    });
  }
}
