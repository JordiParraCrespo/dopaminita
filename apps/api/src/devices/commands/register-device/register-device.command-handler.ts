import type { AggregateID } from '@dopaminita/backend-ddd';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { DeviceRepositoryPort } from '../../database/device.repository.port';
import { DEVICE_REPOSITORY } from '../../devices.di-tokens';
import { DeviceEntity } from '../../domain/device.entity';
import { RegisterDeviceCommand } from './register-device.command';

@CommandHandler(RegisterDeviceCommand)
export class RegisterDeviceCommandHandler
  implements ICommandHandler<RegisterDeviceCommand, AggregateID>
{
  constructor(@Inject(DEVICE_REPOSITORY) private readonly devices: DeviceRepositoryPort) {}

  async execute(command: RegisterDeviceCommand): Promise<AggregateID> {
    const { ownerId, kind, name, installId, protection, version, goodbyeHash } = command;
    const registration = { kind, name, installId, protection, version, goodbyeHash };
    const now = new Date();
    const known = await this.devices.findByInstall(ownerId, installId);
    const device = known.unwrapOrElse(() => DeviceEntity.register(ownerId, registration, now));
    if (known.isSome()) device.registerAgain(registration, now);
    await this.devices.save(device);
    return device.id;
  }
}
