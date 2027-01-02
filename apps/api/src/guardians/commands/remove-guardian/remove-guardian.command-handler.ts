import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { LockRepositoryPort } from '../../../locks/database/lock.repository.port';
import { LockErrors } from '../../../locks/domain/lock.errors';
import { LOCK_REPOSITORY } from '../../../locks/locks.di-tokens';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { RemoveGuardianCommand } from './remove-guardian.command';

@CommandHandler(RemoveGuardianCommand)
export class RemoveGuardianCommandHandler implements ICommandHandler<RemoveGuardianCommand, void> {
  constructor(
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
  ) {}

  async execute({ ownerId, guardianId }: RemoveGuardianCommand): Promise<void> {
    const guardian = (await this.guardians.findOne(guardianId)).filter(
      (found) => found.ownerId === ownerId,
    );
    if (guardian.isNone()) throw new AppError(GuardianErrors.NOT_FOUND);
    const found = guardian.unwrap();
    // Whoever never accepted holds no key, so taking the invitation back loosens nothing.
    if (found.isActive && !(await this.locks.of(ownerId)).canLoosen(new Date())) {
      throw new AppError(LockErrors.LOCKED);
    }
    found.leave('owner');
    await this.guardians.delete(found);
  }
}
