import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { RequestRepositoryPort } from '../../database/request.repository.port';
import { RequestErrors } from '../../domain/request.errors';
import { REQUEST_REPOSITORY } from '../../requests.di-tokens';
import { NudgeRequestCommand } from './nudge-request.command';

@CommandHandler(NudgeRequestCommand)
export class NudgeRequestCommandHandler implements ICommandHandler<NudgeRequestCommand, void> {
  constructor(@Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort) {}

  async execute({ ownerId, requestId }: NudgeRequestCommand): Promise<void> {
    const now = new Date();
    let nudged = false;
    const request = await this.requests.edit({ id: requestId, ownerId }, (found) => {
      nudged = found.nudge(now);
    });
    if (request.isNone()) throw new AppError(RequestErrors.NOT_FOUND);
    if (nudged) return;
    const retryAt = request.unwrap().nextNudgeAt(now);
    if (!request.unwrap().isWaiting || !retryAt) throw new AppError(RequestErrors.NOT_WAITING);
    throw new AppError(RequestErrors.NUDGED_ALREADY, { extensions: { retryAt } });
  }
}
