import { AppError } from '@dopaminita/backend-core';
import type { AggregateID } from '@dopaminita/backend-ddd';
import { LOCK_LIMITS } from '@dopaminita/shared';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { BlockRepositoryPort } from '../../database/block.repository.port';
import { BlockEntity } from '../../domain/block.entity';
import { LockErrors } from '../../domain/lock.errors';
import { BLOCK_REPOSITORY } from '../../locks.di-tokens';
import { CreateBlockCommand } from './create-block.command';

/** Puts something on the list. Always allowed: a longer list is a tighter lock. */
@CommandHandler(CreateBlockCommand)
export class CreateBlockCommandHandler implements ICommandHandler<CreateBlockCommand, AggregateID> {
  constructor(@Inject(BLOCK_REPOSITORY) private readonly blocks: BlockRepositoryPort) {}

  async execute(command: CreateBlockCommand): Promise<AggregateID> {
    const block = BlockEntity.add(command);
    const outcome = await this.blocks.insertWithin(block, LOCK_LIMITS.MAX_BLOCKS);
    if (outcome === 'exists') throw new AppError(LockErrors.BLOCK_EXISTS);
    if (outcome === 'full') throw new AppError(LockErrors.TOO_MANY_BLOCKS);
    return block.id;
  }
}
