import type { Option } from 'oxide.ts';
import type { DeviceEntity } from '../domain/device.entity';

export interface DeviceRepositoryPort {
  /** Adds the device, or replaces what is known of the same installation. */
  save(device: DeviceEntity): Promise<void>;
  delete(device: DeviceEntity): Promise<void>;
  /** In the order they were added. */
  findByOwner(ownerId: string): Promise<DeviceEntity[]>;
  findOne(ownerId: string, id: string): Promise<Option<DeviceEntity>>;
  findByInstall(ownerId: string, installId: string): Promise<Option<DeviceEntity>>;
  findByGoodbye(goodbyeHash: string): Promise<Option<DeviceEntity>>;
  /** Devices nobody has missed yet that were last seen before `before`. */
  findMissing(before: Date, limit: number): Promise<DeviceEntity[]>;
}
