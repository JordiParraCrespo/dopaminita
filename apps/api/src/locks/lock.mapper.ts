import { Injectable } from '@nestjs/common';
import type { LockOrmEntity } from './database/lock.orm-entity';
import { LockEntity } from './domain/lock.entity';

@Injectable()
export class LockMapper {
  toPersistence(lock: LockEntity): LockOrmEntity {
    const { id, ...row } = lock.getProps();
    return { ownerId: id, ...row };
  }

  toDomain({ ownerId, createdAt, updatedAt, ...props }: LockOrmEntity): LockEntity {
    return LockEntity.create({ id: ownerId, createdAt, updatedAt, props });
  }
}
