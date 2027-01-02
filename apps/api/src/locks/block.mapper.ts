import { Injectable } from '@nestjs/common';
import type { BlockOrmEntity } from './database/block.orm-entity';
import { BlockEntity } from './domain/block.entity';

@Injectable()
export class BlockMapper {
  toPersistence(block: BlockEntity): BlockOrmEntity {
    return { ...block.getProps() };
  }

  toDomain({ id, createdAt, updatedAt, ...props }: BlockOrmEntity): BlockEntity {
    return BlockEntity.create({ id, createdAt, updatedAt, props });
  }
}
