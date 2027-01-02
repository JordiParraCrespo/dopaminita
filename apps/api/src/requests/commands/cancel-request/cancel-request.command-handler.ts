import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { RequestRepositoryPort } from '../../database/request.repository.port';
import { RequestErrors } from '../../domain/request.errors';
import { REQUEST_REPOSITORY } from '../../requests.di-tokens';
import { CancelRequestCommand } from './cancel-request.command';

@CommandHandler(CancelRequestCommand)
export class CancelRequestCommandHandler implements ICommandHandler<CancelRequestCommand, void> {
  constructor(@Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort) {}

  async execute({ ownerId, requestId }: CancelRequestCommand): Promise<void> {
    let cancelled = false;
    const request = await this.requests.edit({ id: requestId, ownerId }, (found) => {
      cancelled = found.cancel(new Date());
    });
    if (request.isNone()) throw new AppError(RequestErrors.NOT_FOUND);
    if (!cancelled) throw new AppError(RequestErrors.NOT_WAITING);
  }
}
