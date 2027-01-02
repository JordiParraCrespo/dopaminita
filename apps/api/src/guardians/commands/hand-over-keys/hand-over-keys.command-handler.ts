import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { BlockRepositoryPort } from '../../../locks/database/block.repository.port';
import type { LockRepositoryPort } from '../../../locks/database/lock.repository.port';
import { LockErrors } from '../../../locks/domain/lock.errors';
import { BLOCK_REPOSITORY, LOCK_REPOSITORY } from '../../../locks/locks.di-tokens';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { HandOverKeysCommand } from './hand-over-keys.command';

/**
 * From here on the rules are the guardians' to open. It waits for one of them
 * to have accepted: a lock whose keys nobody holds opens for nobody. Called
 * with the keys already handed over, it ends a change window early.
 */
@CommandHandler(HandOverKeysCommand)
export class HandOverKeysCommandHandler implements ICommandHandler<HandOverKeysCommand, void> {
  constructor(
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
    @Inject(BLOCK_REPOSITORY) private readonly blocks: BlockRepositoryPort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
  ) {}

  async execute({ ownerId }: HandOverKeysCommand): Promise<void> {
    const [lock, blocks, guardians] = await Promise.all([
      this.locks.of(ownerId),
      this.blocks.findByOwner(ownerId),
      this.guardians.findByOwner(ownerId),
    ]);
    if (!lock.isOn && !(blocks.length && guardians.some((guardian) => guardian.isActive))) {
      throw new AppError(LockErrors.NOT_READY);
    }
    lock.handOverKeys(new Date());
    await this.locks.save(lock);
  }
}
