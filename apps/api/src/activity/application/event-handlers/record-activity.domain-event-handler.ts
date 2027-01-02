import type { DomainEvent } from '@dopaminita/backend-ddd';
import type { ActivityType } from '@dopaminita/shared';
import { Inject, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { DeviceMovedDomainEvent } from '../../../devices/domain/events/device-moved.domain-event';
import { GuardianChangedDomainEvent } from '../../../guardians/domain/events/guardian-changed.domain-event';
import { BlockChangedDomainEvent } from '../../../locks/domain/events/block-changed.domain-event';
import { LockTurnedDomainEvent } from '../../../locks/domain/events/lock-turned.domain-event';
import { RequestMovedDomainEvent } from '../../../requests/domain/events/request-moved.domain-event';
import { ACTIVITY_REPOSITORY } from '../../activity.di-tokens';
import type { ActivityRepositoryPort } from '../../database/activity.repository.port';
import type { ActivityData } from '../../domain/activity.types';

/** Writes down what happened, so the owner and the guardians read the same story. */
@Injectable()
export class RecordActivityDomainEventHandler {
  constructor(@Inject(ACTIVITY_REPOSITORY) private readonly activity: ActivityRepositoryPort) {}

  @OnEvent(LockTurnedDomainEvent.name, { suppressErrors: false })
  async onLock(event: LockTurnedDomainEvent): Promise<void> {
    await this.record(event, event.on ? 'lock.on' : 'lock.off', {});
  }

  @OnEvent(BlockChangedDomainEvent.name, { suppressErrors: false })
  async onBlock(event: BlockChangedDomainEvent): Promise<void> {
    await this.record(event, `block.${event.change}`, { blocks: [event.name] });
  }

  @OnEvent(GuardianChangedDomainEvent.name, { suppressErrors: false })
  async onGuardian(event: GuardianChangedDomainEvent): Promise<void> {
    await this.record(event, `guardian.${event.change}`, {
      guardian: event.name,
      character: event.character,
    });
  }

  @OnEvent(DeviceMovedDomainEvent.name, { suppressErrors: false })
  async onDevice(event: DeviceMovedDomainEvent): Promise<void> {
    await this.record(event, `device.${event.move}`, { device: event.name });
  }

  @OnEvent(RequestMovedDomainEvent.name, { suppressErrors: false })
  async onRequest(event: RequestMovedDomainEvent): Promise<void> {
    const { aggregateId, kind, blocks, minutes, asked, message } = event;
    const { guardianName, guardianCharacter } = event;
    await this.record(event, `request.${event.move}`, {
      requestId: aggregateId,
      kind,
      blocks,
      minutes,
      ...(asked && { reason: asked }),
      ...(guardianName && { guardian: guardianName }),
      ...(guardianCharacter && { character: guardianCharacter }),
      ...(message && { message }),
    });
  }

  private record(
    event: DomainEvent & { ownerId: string },
    type: ActivityType,
    data: ActivityData,
  ): Promise<void> {
    const createdAt = new Date(event.metadata.timestamp);
    return this.activity.record({ id: event.id, ownerId: event.ownerId, type, data, createdAt });
  }
}
