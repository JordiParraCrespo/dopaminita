import { AppError } from '@dopaminita/backend-core';
import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandBus } from '@nestjs/cqrs';
import type { Request, Response } from 'express';
import { hashSecret } from '../../locks/domain/secret.factory';
import { ArriveGuardianCommand } from '../commands/arrive-guardian/arrive-guardian.command';
import type { GuardianRepositoryPort } from '../database/guardian.repository.port';
import type { GuardianDeviceRepositoryPort } from '../database/guardian-device.repository.port';
import type { GuardianEntity } from '../domain/guardian.entity';
import { GuardianErrors } from '../domain/guardian.errors';
import type { GuardianDevice } from '../domain/guardian-device.types';
import { GUARDIAN_DEVICE_REPOSITORY, GUARDIAN_REPOSITORY } from '../guardians.di-tokens';
import {
  readGuardianCookie,
  servesHttps,
  setGuardianCookie,
} from '../infrastructure/guardian-cookie.util';

/** Who is asking on a `guardian/:guardianId` route. */
export interface SeatedGuardian {
  guardian: GuardianEntity;
  device: GuardianDevice;
}

export type GuardianRequest = Request & { seated?: SeatedGuardian };

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/**
 * Admits a browser that was set up as the guardian in the path. The id alone
 * opens nothing: the owner knows it, and it travels in every link they share.
 */
@Injectable()
export class GuardianGuard implements CanActivate {
  constructor(
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(GUARDIAN_DEVICE_REPOSITORY) private readonly devices: GuardianDeviceRepositoryPort,
    private readonly commandBus: CommandBus,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<GuardianRequest>();
    const guardianId = String(request.params.guardianId);
    const token = readGuardianCookie(request);
    if (!token || !UUID.test(guardianId)) throw new AppError(GuardianErrors.SIGNED_OUT);
    const device = await this.devices.visit(guardianId, hashSecret(token), new Date());
    if (!device) throw new AppError(GuardianErrors.SIGNED_OUT);
    if (!device.hasArrived) {
      await this.commandBus.execute(new ArriveGuardianCommand({ guardianId, deviceId: device.id }));
    }
    const guardian = (await this.guardians.findOne(guardianId)).unwrapOr(null as never);
    if (!guardian) throw new AppError(GuardianErrors.SIGNED_OUT);
    request.seated = { guardian, device };
    setGuardianCookie(context.switchToHttp().getResponse<Response>(), {
      guardianId,
      token,
      secure: servesHttps(this.config),
    });
    return true;
  }
}
