import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { GuardianDeviceRepositoryPort } from '../../database/guardian-device.repository.port';
import { GUARDIAN_DEVICE_REPOSITORY } from '../../guardians.di-tokens';
import { SavePushCommand } from './save-push.command';

@CommandHandler(SavePushCommand)
export class SavePushCommandHandler implements ICommandHandler<SavePushCommand, void> {
  constructor(
    @Inject(GUARDIAN_DEVICE_REPOSITORY) private readonly devices: GuardianDeviceRepositoryPort,
  ) {}

  async execute({ deviceId, guardianId, subscription }: SavePushCommand): Promise<void> {
    await this.devices.savePush(deviceId, guardianId, subscription);
  }
}
