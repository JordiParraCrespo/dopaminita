import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { DeviceRepositoryPort } from '../../database/device.repository.port';
import { DEVICE_REPOSITORY } from '../../devices.di-tokens';
import { SayGoodbyeCommand } from './say-goodbye.command';

/** Silent about a token it does not know: the page that asks has nobody signed in to tell. */
@CommandHandler(SayGoodbyeCommand)
export class SayGoodbyeCommandHandler implements ICommandHandler<SayGoodbyeCommand, void> {
  constructor(@Inject(DEVICE_REPOSITORY) private readonly devices: DeviceRepositoryPort) {}

  async execute({ goodbyeHash }: SayGoodbyeCommand): Promise<void> {
    const found = await this.devices.findByGoodbye(goodbyeHash);
    if (found.isNone()) return;
    const device = found.unwrap();
    device.sayGoodbye(new Date());
    await this.devices.save(device);
  }
}
