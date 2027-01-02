import { AppError } from '@dopaminita/backend-core';
import type { AggregateID } from '@dopaminita/backend-ddd';
import { LOCK_LIMITS } from '@dopaminita/shared';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { LockRepositoryPort } from '../../../locks/database/lock.repository.port';
import { LockErrors } from '../../../locks/domain/lock.errors';
import { LOCK_REPOSITORY } from '../../../locks/locks.di-tokens';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianEntity } from '../../domain/guardian.entity';
import { GuardianErrors } from '../../domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { InviteGuardianCommand } from './invite-guardian.command';

/**
 * Asks someone to hold a key. Once the keys are handed over it loosens the
 * lock, because the next guardian could be the owner on another browser.
 */
@CommandHandler(InviteGuardianCommand)
export class InviteGuardianCommandHandler
  implements ICommandHandler<InviteGuardianCommand, AggregateID>
{
  constructor(
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
  ) {}

  async execute(command: InviteGuardianCommand): Promise<AggregateID> {
    const { ownerId, name, character, locale, inviteHash, now } = command;
    if (!(await this.locks.of(ownerId)).canLoosen(now)) throw new AppError(LockErrors.LOCKED);
    const guardian = GuardianEntity.invite({ ownerId, name, character, locale }, inviteHash, now);
    if (!(await this.guardians.insertWithin(guardian, LOCK_LIMITS.MAX_GUARDIANS))) {
      throw new AppError(GuardianErrors.TOO_MANY);
    }
    return guardian.id;
  }
}
