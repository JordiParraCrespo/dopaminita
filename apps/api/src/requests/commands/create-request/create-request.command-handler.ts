import { AppError } from '@dopaminita/backend-core';
import type { AggregateID } from '@dopaminita/backend-ddd';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { BlockRepositoryPort } from '../../../locks/database/block.repository.port';
import type { LockRepositoryPort } from '../../../locks/database/lock.repository.port';
import { BLOCK_REPOSITORY, LOCK_REPOSITORY } from '../../../locks/locks.di-tokens';
import type { RequestRepositoryPort } from '../../database/request.repository.port';
import { RequestEntity, type RequestedBlock } from '../../domain/request.entity';
import { RequestErrors } from '../../domain/request.errors';
import { REQUEST_REPOSITORY } from '../../requests.di-tokens';
import { CreateRequestCommand } from './create-request.command';

/**
 * Asks the guardians. With no guardian left the request is made all the same:
 * nobody can answer it, and a day later it opens on its own.
 */
@CommandHandler(CreateRequestCommand)
export class CreateRequestCommandHandler
  implements ICommandHandler<CreateRequestCommand, AggregateID>
{
  constructor(
    @Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort,
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
    @Inject(BLOCK_REPOSITORY) private readonly blocks: BlockRepositoryPort,
  ) {}

  async execute(command: CreateRequestCommand): Promise<AggregateID> {
    const { ownerId, kind, minutes, reason, source } = command;
    if (!(await this.locks.of(ownerId)).isOn) throw new AppError(RequestErrors.NOTHING_TO_ASK);
    const blocks = kind === 'open' ? await this.find(ownerId, command.blockIds) : [];
    const request = RequestEntity.ask(
      { ownerId, kind, blocks, minutes, reason, source },
      new Date(),
    );
    if (!(await this.requests.insert(request))) throw new AppError(RequestErrors.ALREADY_WAITING);
    return request.id;
  }

  private async find(ownerId: string, blockIds: string[]): Promise<RequestedBlock[]> {
    const wanted = new Set(blockIds);
    const found = (await this.blocks.findByOwner(ownerId)).filter(({ id }) => wanted.has(id));
    if (found.length !== wanted.size) throw new AppError(RequestErrors.UNKNOWN_BLOCK);
    return found.map(({ id, name, service }) => ({ id, name, service }));
  }
}
