import { Injectable } from '@nestjs/common';
import type { DeviceOrmEntity } from './database/device.orm-entity';
import { DeviceEntity } from './domain/device.entity';

@Injectable()
export class DeviceMapper {
  toPersistence(device: DeviceEntity): DeviceOrmEntity {
    return { ...device.getProps() };
  }

  toDomain({ id, createdAt, updatedAt, ...props }: DeviceOrmEntity): DeviceEntity {
    return DeviceEntity.create({ id, createdAt, updatedAt, props });
  }
}
