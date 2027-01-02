import { Module, type Provider } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LocksModule } from '../locks/locks.module';
import { QueueModule } from '../queue/queue.module';
import { CheckInDeviceCommandHandler } from './commands/check-in-device/check-in-device.command-handler';
import { CheckInDeviceHttpController } from './commands/check-in-device/check-in-device.http.controller';
import { RegisterDeviceCommandHandler } from './commands/register-device/register-device.command-handler';
import { RegisterDeviceHttpController } from './commands/register-device/register-device.http.controller';
import { RemoveDeviceCommandHandler } from './commands/remove-device/remove-device.command-handler';
import { RemoveDeviceHttpController } from './commands/remove-device/remove-device.http.controller';
import { ReportMissingDevicesCommandHandler } from './commands/report-missing-devices/report-missing-devices.command-handler';
import { SayGoodbyeCommandHandler } from './commands/say-goodbye/say-goodbye.command-handler';
import { SayGoodbyeHttpController } from './commands/say-goodbye/say-goodbye.http.controller';
import { DeviceOrmEntity } from './database/device.orm-entity';
import { DeviceRepository } from './database/device.repository';
import { DeviceMapper } from './device.mapper';
import { DEVICE_REPOSITORY } from './devices.di-tokens';
import { MissingDevicesProcessor } from './infrastructure/missing-devices.processor';

const commandHandlers: Provider[] = [
  RegisterDeviceCommandHandler,
  CheckInDeviceCommandHandler,
  RemoveDeviceCommandHandler,
  SayGoodbyeCommandHandler,
  ReportMissingDevicesCommandHandler,
];

/** The iPhones and browsers that do the blocking, and whether they still do. */
@Module({
  imports: [CqrsModule, LocksModule, QueueModule, TypeOrmModule.forFeature([DeviceOrmEntity])],
  controllers: [
    RegisterDeviceHttpController,
    SayGoodbyeHttpController,
    CheckInDeviceHttpController,
    RemoveDeviceHttpController,
  ],
  providers: [
    ...commandHandlers,
    { provide: DEVICE_REPOSITORY, useClass: DeviceRepository },
    DeviceMapper,
    MissingDevicesProcessor,
  ],
  exports: [DEVICE_REPOSITORY],
})
export class DevicesModule {}
