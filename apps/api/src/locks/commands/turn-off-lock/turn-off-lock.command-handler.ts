import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { LockRepositoryPort } from '../../database/lock.repository.port';
import { LockErrors } from '../../domain/lock.errors';
import { LOCK_REPOSITORY } from '../../locks.di-tokens';
import { TurnOffLockCommand } from './turn-off-lock.command';

/** Takes the keys back from the guardians, if one of them allowed changes. */
@CommandHandler(TurnOffLockCommand)
export class TurnOffLockCommandHandler implements ICommandHandler<TurnOffLockCommand, void> {
  constructor(@Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort) {}

  async execute({ ownerId }: TurnOffLockCommand): Promise<void> {
    const now = new Date();
    const lock = await this.locks.of(ownerId);
    if (!lock.canLoosen(now)) throw new AppError(LockErrors.LOCKED);
    lock.turnOff(now);
    await this.locks.save(lock);
  }
}
