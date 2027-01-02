import { OutboxService } from '@dopaminita/backend-ddd';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { None, type Option, Some } from 'oxide.ts';
import { type FindOptionsWhere, IsNull, LessThan, type Repository } from 'typeorm';
import { DeviceMapper } from '../device.mapper';
import type { DeviceEntity } from '../domain/device.entity';
import { DeviceOrmEntity } from './device.orm-entity';
import type { DeviceRepositoryPort } from './device.repository.port';

@Injectable()
export class DeviceRepository implements DeviceRepositoryPort {
  constructor(
    @InjectRepository(DeviceOrmEntity)
    private readonly repository: Repository<DeviceOrmEntity>,
    private readonly mapper: DeviceMapper,
    private readonly outbox: OutboxService,
  ) {}

  async save(device: DeviceEntity): Promise<void> {
    await this.outbox.writeWithEvents([device], (manager) =>
      manager
        .getRepository(DeviceOrmEntity)
        .upsert(this.mapper.toPersistence(device), ['ownerId', 'installId']),
    );
  }

  async delete(device: DeviceEntity): Promise<void> {
    await this.outbox.writeWithEvents([device], (manager) =>
      manager.getRepository(DeviceOrmEntity).delete({ id: device.id }),
    );
  }

  async findByOwner(ownerId: string): Promise<DeviceEntity[]> {
    const rows = await this.repository.find({
      where: { ownerId },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return rows.map((row) => this.mapper.toDomain(row));
  }

  findOne(ownerId: string, id: string): Promise<Option<DeviceEntity>> {
    return this.find({ ownerId, id });
  }

  findByInstall(ownerId: string, installId: string): Promise<Option<DeviceEntity>> {
    return this.find({ ownerId, installId });
  }

  findByGoodbye(goodbyeHash: string): Promise<Option<DeviceEntity>> {
    return this.find({ goodbyeHash });
  }

  async findMissing(before: Date, limit: number): Promise<DeviceEntity[]> {
    const rows = await this.repository.find({
      where: { lastSeenAt: LessThan(before), quietAt: IsNull(), goneAt: IsNull() },
      order: { lastSeenAt: 'ASC' },
      take: limit,
    });
    return rows.map((row) => this.mapper.toDomain(row));
  }

  private async find(where: FindOptionsWhere<DeviceOrmEntity>): Promise<Option<DeviceEntity>> {
    const row = await this.repository.findOneBy(where);
    return row ? Some(this.mapper.toDomain(row)) : None;
  }
}
