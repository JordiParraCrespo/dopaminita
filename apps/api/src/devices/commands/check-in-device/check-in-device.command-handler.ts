import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { DeviceRepositoryPort } from '../../database/device.repository.port';
import { DEVICE_REPOSITORY } from '../../devices.di-tokens';
import { DeviceErrors } from '../../domain/device.errors';
import { CheckInDeviceCommand } from './check-in-device.command';

@CommandHandler(CheckInDeviceCommand)
export class CheckInDeviceCommandHandler implements ICommandHandler<CheckInDeviceCommand, void> {
  constructor(@Inject(DEVICE_REPOSITORY) private readonly devices: DeviceRepositoryPort) {}

  async execute({ ownerId, deviceId, ...report }: CheckInDeviceCommand): Promise<void> {
    const found = await this.devices.findOne(ownerId, deviceId);
    if (found.isNone()) throw new AppError(DeviceErrors.NOT_FOUND);
    const device = found.unwrap();
    device.checkIn(report, new Date());
    await this.devices.save(device);
  }
}
