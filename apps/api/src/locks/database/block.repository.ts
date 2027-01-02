import { OutboxService } from '@dopaminita/backend-ddd';
import { CUSTOM_SERVICE } from '@dopaminita/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { None, type Option, Some } from 'oxide.ts';
import { DataSource, type Repository } from 'typeorm';
import { BlockMapper } from '../block.mapper';
import type { BlockEntity } from '../domain/block.entity';
import { BlockOrmEntity } from './block.orm-entity';
import type { BlockRepositoryPort, InsertBlockOutcome } from './block.repository.port';

@Injectable()
export class BlockRepository implements BlockRepositoryPort {
  constructor(
    @InjectRepository(BlockOrmEntity)
    private readonly repository: Repository<BlockOrmEntity>,
    private readonly dataSource: DataSource,
    private readonly mapper: BlockMapper,
    private readonly outbox: OutboxService,
  ) {}

  async insertWithin(block: BlockEntity, cap: number): Promise<InsertBlockOutcome> {
    const { ownerId, service } = block;
    const outcome = await this.dataSource.transaction(async (manager) => {
      // Counting and inserting are one step per person, or two requests at once
      // both find the last free place.
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`block:${ownerId}`]);
      const blocks = manager.getRepository(BlockOrmEntity);
      if (service !== CUSTOM_SERVICE && (await blocks.existsBy({ ownerId, service }))) {
        return 'exists' as const;
      }
      if ((await blocks.countBy({ ownerId })) >= cap) return 'full' as const;
      await blocks.insert(this.mapper.toPersistence(block));
      await this.outbox.stageEvents(manager, block.domainEvents);
      return 'inserted' as const;
    });
    block.clearEvents();
    if (outcome === 'inserted') await this.outbox.wake();
    return outcome;
  }

  async save(block: BlockEntity): Promise<void> {
    await this.outbox.writeWithEvents([block], (manager) =>
      manager
        .getRepository(BlockOrmEntity)
        .update({ id: block.id }, this.mapper.toPersistence(block)),
    );
  }

  async delete(block: BlockEntity): Promise<void> {
    await this.outbox.writeWithEvents([block], (manager) =>
      manager.getRepository(BlockOrmEntity).delete({ id: block.id }),
    );
  }

  async findByOwner(ownerId: string): Promise<BlockEntity[]> {
    const rows = await this.repository.find({
      where: { ownerId },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return rows.map((row) => this.mapper.toDomain(row));
  }

  async findOne(ownerId: string, id: string): Promise<Option<BlockEntity>> {
    const row = await this.repository.findOneBy({ id, ownerId });
    return row ? Some(this.mapper.toDomain(row)) : None;
  }
}
