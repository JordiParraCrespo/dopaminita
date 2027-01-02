import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { Activity } from '../domain/activity.types';
import { ActivityOrmEntity } from './activity.orm-entity';
import type { ActivityRepositoryPort } from './activity.repository.port';

/** Postgres answers this when what an insert refers to is gone. */
const FOREIGN_KEY_VIOLATION = '23503';

@Injectable()
export class ActivityRepository implements ActivityRepositoryPort {
  constructor(
    @InjectRepository(ActivityOrmEntity)
    private readonly repository: Repository<ActivityOrmEntity>,
  ) {}

  async record(activity: Activity): Promise<void> {
    try {
      await this.repository
        .createQueryBuilder()
        .insert()
        .values(activity as Parameters<Repository<ActivityOrmEntity>['insert']>[0])
        .orIgnore()
        .execute();
    } catch (error) {
      // Somebody who closed their account has no list left to add to.
      if ((error as { code?: string }).code !== FOREIGN_KEY_VIOLATION) throw error;
    }
  }

  async findNewest(ownerId: string, limit: number, before?: string): Promise<Activity[]> {
    const query = this.repository
      .createQueryBuilder('activity')
      .where('activity."ownerId" = :ownerId', { ownerId })
      .orderBy('activity."createdAt"', 'DESC')
      .addOrderBy('activity."id"', 'DESC')
      .limit(limit);
    if (before) {
      // Compared inside Postgres, which keeps microseconds that a JS date drops.
      query.andWhere(
        `(activity."createdAt", activity."id") <
         (SELECT "createdAt", "id" FROM "activity" WHERE "id" = :before AND "ownerId" = :ownerId)`,
        { before },
      );
    }
    return query.getMany();
  }
}
