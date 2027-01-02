import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { BlockRepositoryPort } from '../../database/block.repository.port';
import type { LockRepositoryPort } from '../../database/lock.repository.port';
import { LockErrors } from '../../domain/lock.errors';
import { BLOCK_REPOSITORY, LOCK_REPOSITORY } from '../../locks.di-tokens';
import { UpdateBlockCommand } from './update-block.command';

@CommandHandler(UpdateBlockCommand)
export class UpdateBlockCommandHandler implements ICommandHandler<UpdateBlockCommand, void> {
  constructor(
    @Inject(BLOCK_REPOSITORY) private readonly blocks: BlockRepositoryPort,
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
  ) {}

  async execute({ ownerId, blockId, name, domains, onPhone }: UpdateBlockCommand): Promise<void> {
    const found = await this.blocks.findOne(ownerId, blockId);
    if (found.isNone()) throw new AppError(LockErrors.BLOCK_NOT_FOUND);
    const block = found.unwrap();
    const edit = { name, domains, onPhone };
    if (block.loosensWith(edit) && !(await this.locks.of(ownerId)).canLoosen(new Date())) {
      throw new AppError(LockErrors.LOCKED);
    }
    block.edit(edit);
    await this.blocks.save(block);
  }
}
