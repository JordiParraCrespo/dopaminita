import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { RequestRepositoryPort } from '../../database/request.repository.port';
import { RequestErrors } from '../../domain/request.errors';
import { REQUEST_REPOSITORY } from '../../requests.di-tokens';
import { CloseRequestCommand } from './close-request.command';

@CommandHandler(CloseRequestCommand)
export class CloseRequestCommandHandler implements ICommandHandler<CloseRequestCommand, void> {
  constructor(@Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort) {}

  async execute({ ownerId, requestId }: CloseRequestCommand): Promise<void> {
    const request = await this.requests.edit({ id: requestId, ownerId }, (found) => {
      found.close(new Date());
    });
    if (request.isNone()) throw new AppError(RequestErrors.NOT_FOUND);
  }
}
