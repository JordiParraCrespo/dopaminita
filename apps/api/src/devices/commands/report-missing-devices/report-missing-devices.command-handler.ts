import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { DeviceRepositoryPort } from '../../database/device.repository.port';
import { DEVICE_REPOSITORY } from '../../devices.di-tokens';
import { DeviceEntity } from '../../domain/device.entity';
import { ReportMissingDevicesCommand } from './report-missing-devices.command';

const AT_ONCE = 200;

/**
 * Finds the devices that stopped checking in. Nothing tells the server that
 * the iPhone app was deleted, so its silence is all there is to go by.
 */
@CommandHandler(ReportMissingDevicesCommand)
export class ReportMissingDevicesCommandHandler
  implements ICommandHandler<ReportMissingDevicesCommand, void>
{
  constructor(@Inject(DEVICE_REPOSITORY) private readonly devices: DeviceRepositoryPort) {}

  async execute(): Promise<void> {
    const now = new Date();
    for (const device of await this.devices.findMissing(DeviceEntity.quietBefore(now), AT_ONCE)) {
      device.missed(now);
      await this.devices.save(device);
    }
  }
}
