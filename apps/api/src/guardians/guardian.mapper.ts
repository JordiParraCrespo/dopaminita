import { Injectable } from '@nestjs/common';
import type { GuardianOrmEntity } from './database/guardian.orm-entity';
import { GuardianEntity } from './domain/guardian.entity';

@Injectable()
export class GuardianMapper {
  toPersistence(guardian: GuardianEntity): GuardianOrmEntity {
    return { ...guardian.getProps() };
  }

  toDomain({ id, createdAt, updatedAt, ...props }: GuardianOrmEntity): GuardianEntity {
    return GuardianEntity.create({ id, createdAt, updatedAt, props });
  }
}
