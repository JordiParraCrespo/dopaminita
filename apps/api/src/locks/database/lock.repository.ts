import { OutboxService } from '@dopaminita/backend-ddd';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { LockEntity } from '../domain/lock.entity';
import { LockMapper } from '../lock.mapper';
import { LockOrmEntity } from './lock.orm-entity';
import type { LockRepositoryPort } from './lock.repository.port';

@Injectable()
export class LockRepository implements LockRepositoryPort {
  constructor(
    @InjectRepository(LockOrmEntity)
    private readonly repository: Repository<LockOrmEntity>,
    private readonly mapper: LockMapper,
    private readonly outbox: OutboxService,
  ) {}

  async of(ownerId: string): Promise<LockEntity> {
    const row = await this.repository.findOneBy({ ownerId });
    return row ? this.mapper.toDomain(row) : LockEntity.untouched(ownerId);
  }

  async save(lock: LockEntity): Promise<void> {
    await this.outbox.writeWithEvents([lock], (manager) =>
      manager.getRepository(LockOrmEntity).upsert(this.mapper.toPersistence(lock), ['ownerId']),
    );
  }
}
