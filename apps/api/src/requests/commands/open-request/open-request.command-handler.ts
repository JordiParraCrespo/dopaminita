import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { GuardianRepositoryPort } from '../../../guardians/database/guardian.repository.port';
import { GUARDIAN_REPOSITORY } from '../../../guardians/guardians.di-tokens';
import type { KeyedHashPort } from '../../../locks/infrastructure/keyed-hash.port';
import { KEYED_HASH } from '../../../locks/locks.di-tokens';
import type { RequestRepositoryPort } from '../../database/request.repository.port';
import { pinText } from '../../domain/pin.factory';
import type { PinOutcome, RequestEntity } from '../../domain/request.entity';
import { RequestErrors } from '../../domain/request.errors';
import { REQUEST_REPOSITORY } from '../../requests.di-tokens';
import { OpenRequestCommand } from './open-request.command';

/**
 * Opens what was asked for, with a guardian's PIN or after a day of silence.
 * The refusal is thrown once the request is saved: thrown inside, it would
 * undo the count of wrong guesses with everything else.
 */
@CommandHandler(OpenRequestCommand)
export class OpenRequestCommandHandler implements ICommandHandler<OpenRequestCommand, void> {
  constructor(
    @Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(KEYED_HASH) private readonly hashes: KeyedHashPort,
  ) {}

  async execute({ ownerId, requestId, pin }: OpenRequestCommand): Promise<void> {
    const now = new Date();
    const names = new Map(
      (await this.guardians.findByOwner(ownerId)).map(({ id, name }) => [id, name]),
    );
    let refusal: AppError | null = null;
    const request = await this.requests.edit({ id: requestId, ownerId }, (found) => {
      if (!found.isWaiting) refusal = new AppError(RequestErrors.NOT_WAITING);
      else if (pin === undefined) refusal = this.alone(found, now);
      else refusal = refusalOf(this.withPin(found, pin, names, now));
    });
    if (request.isNone()) throw new AppError(RequestErrors.NOT_FOUND);
    if (refusal) throw refusal;
  }

  private alone(request: RequestEntity, now: Date): AppError | null {
    const { aloneAt } = request;
    if (request.openAlone(now)) return null;
    return new AppError(RequestErrors.NEEDS_PIN, { extensions: { aloneAt } });
  }

  private withPin(
    request: RequestEntity,
    pin: string,
    names: ReadonlyMap<string, string>,
    now: Date,
  ): PinOutcome {
    return request.tryPin(
      ({ guardianId, pinHash }) =>
        pinHash === this.hashes.digest('pin', pinText(request.id, guardianId, pin)),
      (guardianId) => names.get(guardianId) ?? null,
      now,
    );
  }
}

function refusalOf(outcome: PinOutcome): AppError | null {
  if (outcome.result === 'opened') return null;
  if (outcome.result === 'no-pin') return new AppError(RequestErrors.NO_PIN);
  const { attemptsLeft } = outcome;
  return new AppError(RequestErrors.WRONG_PIN, { extensions: { attemptsLeft } });
}
