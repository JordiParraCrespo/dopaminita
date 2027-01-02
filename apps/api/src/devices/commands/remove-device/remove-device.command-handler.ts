import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { LockRepositoryPort } from '../../../locks/database/lock.repository.port';
import { LockErrors } from '../../../locks/domain/lock.errors';
import { LOCK_REPOSITORY } from '../../../locks/locks.di-tokens';
import type { DeviceRepositoryPort } from '../../database/device.repository.port';
import { DEVICE_REPOSITORY } from '../../devices.di-tokens';
import { DeviceErrors } from '../../domain/device.errors';
import { RemoveDeviceCommand } from './remove-device.command';

/** Takes a device off the list. One that is gone already may go without a PIN. */
@CommandHandler(RemoveDeviceCommand)
export class RemoveDeviceCommandHandler implements ICommandHandler<RemoveDeviceCommand, void> {
  constructor(
    @Inject(DEVICE_REPOSITORY) private readonly devices: DeviceRepositoryPort,
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
  ) {}

  async execute({ ownerId, deviceId }: RemoveDeviceCommand): Promise<void> {
    const now = new Date();
    const found = await this.devices.findOne(ownerId, deviceId);
    if (found.isNone()) throw new AppError(DeviceErrors.NOT_FOUND);
    const device = found.unwrap();
    if (device.state !== 'gone' && !(await this.locks.of(ownerId)).canLoosen(now)) {
      throw new AppError(LockErrors.LOCKED);
    }
    device.sayGoodbye(now);
    await this.devices.delete(device);
  }
}
