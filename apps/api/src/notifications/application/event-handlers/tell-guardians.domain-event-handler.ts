import type { DomainEvent } from '@dopaminita/backend-ddd';
import { I18nService } from '@dopaminita/backend-i18n';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import { DeviceMovedDomainEvent } from '../../../devices/domain/events/device-moved.domain-event';
import type { GuardianRepositoryPort } from '../../../guardians/database/guardian.repository.port';
import { GuardianChangedDomainEvent } from '../../../guardians/domain/events/guardian-changed.domain-event';
import { guardianUrl } from '../../../guardians/domain/guardian-link.factory';
import { GUARDIAN_REPOSITORY } from '../../../guardians/guardians.di-tokens';
import type { LockRepositoryPort } from '../../../locks/database/lock.repository.port';
import { BlockChangedDomainEvent } from '../../../locks/domain/events/block-changed.domain-event';
import { LockTurnedDomainEvent } from '../../../locks/domain/events/lock-turned.domain-event';
import { LOCK_REPOSITORY } from '../../../locks/locks.di-tokens';
import { RequestMovedDomainEvent } from '../../../requests/domain/events/request-moved.domain-event';
import type { UserRepositoryPort } from '../../../users/database/user.repository.port';
import { USER_REPOSITORY } from '../../../users/user.di-tokens';
import { NOTE_QUEUE } from '../../notifications.di-tokens';
import type { NoteQueuePort } from '../note-queue.port';
import {
  blockStory,
  deviceStory,
  guardianStory,
  lockStory,
  requestStory,
  type Story,
  tell,
} from '../story.factory';

/** Tells every guardian, each in their own language, what they should know about. */
@Injectable()
export class TellGuardiansDomainEventHandler {
  constructor(
    @Inject(NOTE_QUEUE) private readonly notes: NoteQueuePort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    private readonly i18n: I18nService,
    private readonly config: ConfigService,
  ) {}

  @OnEvent(RequestMovedDomainEvent.name, { suppressErrors: false })
  onRequest(event: RequestMovedDomainEvent): Promise<void> {
    return this.tellAll(event, requestStory(event));
  }

  @OnEvent(LockTurnedDomainEvent.name, { suppressErrors: false })
  onLock(event: LockTurnedDomainEvent): Promise<void> {
    return this.tellAll(event, lockStory(event));
  }

  @OnEvent(BlockChangedDomainEvent.name, { suppressErrors: false })
  onBlock(event: BlockChangedDomainEvent): Promise<void> {
    return this.tellAll(event, blockStory(event));
  }

  @OnEvent(GuardianChangedDomainEvent.name, { suppressErrors: false })
  onGuardian(event: GuardianChangedDomainEvent): Promise<void> {
    return this.tellAll(event, guardianStory(event));
  }

  @OnEvent(DeviceMovedDomainEvent.name, { suppressErrors: false })
  onDevice(event: DeviceMovedDomainEvent): Promise<void> {
    return this.tellAll(event, deviceStory(event));
  }

  private async tellAll(
    { id, ownerId }: DomainEvent & { ownerId: string },
    story: Story | null,
  ): Promise<void> {
    if (!story) return;
    if (story.whenLocked && !(await this.locks.of(ownerId)).isOn) return;
    const owner = await this.users.findOneById(ownerId);
    if (owner.isNone()) return;
    const { firstName } = owner.unwrap();
    const guardians = (await this.guardians.findByOwner(ownerId)).filter(
      (guardian) => guardian.isActive && !story.skip?.includes(guardian.id),
    );
    for (const guardian of guardians) {
      const words = tell(story, firstName, this.i18n.for(guardian.locale));
      const url = guardianUrl(this.config.getOrThrow('app.frontendUrl'), guardian.id);
      await this.notes.add(id, guardian.id, { ...words, url, tag: story.tag });
    }
  }
}
