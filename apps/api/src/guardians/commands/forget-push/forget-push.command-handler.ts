import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { GuardianDeviceRepositoryPort } from '../../database/guardian-device.repository.port';
import { GUARDIAN_DEVICE_REPOSITORY } from '../../guardians.di-tokens';
import { ForgetPushCommand } from './forget-push.command';

@CommandHandler(ForgetPushCommand)
export class ForgetPushCommandHandler implements ICommandHandler<ForgetPushCommand, void> {
  constructor(
    @Inject(GUARDIAN_DEVICE_REPOSITORY) private readonly devices: GuardianDeviceRepositoryPort,
  ) {}

  async execute({ deviceId }: ForgetPushCommand): Promise<void> {
    await this.devices.forgetPush(deviceId);
  }
}
