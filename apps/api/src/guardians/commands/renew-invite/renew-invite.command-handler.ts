import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { LockRepositoryPort } from '../../../locks/database/lock.repository.port';
import { LockErrors } from '../../../locks/domain/lock.errors';
import { LOCK_REPOSITORY } from '../../../locks/locks.di-tokens';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { RenewInviteCommand } from './renew-invite.command';

/**
 * Makes a new link for someone who lost theirs. Locked, this needs a guardian's
 * yes like any other loosening: whoever opens the link holds that guardian's key.
 */
@CommandHandler(RenewInviteCommand)
export class RenewInviteCommandHandler implements ICommandHandler<RenewInviteCommand, void> {
  constructor(
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
  ) {}

  async execute({ ownerId, guardianId, inviteHash, now }: RenewInviteCommand): Promise<void> {
    const guardian = (await this.guardians.findOne(guardianId)).filter(
      (found) => found.ownerId === ownerId,
    );
    if (guardian.isNone()) throw new AppError(GuardianErrors.NOT_FOUND);
    if (!(await this.locks.of(ownerId)).canLoosen(now)) throw new AppError(LockErrors.LOCKED);
    const found = guardian.unwrap();
    found.renewInvite(inviteHash, now);
    await this.guardians.save(found);
  }
}
