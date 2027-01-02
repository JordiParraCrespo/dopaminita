import { OutboxService } from '@dopaminita/backend-ddd';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { None, type Option, Some } from 'oxide.ts';
import {
  DataSource,
  type EntityManager,
  In,
  IsNull,
  MoreThan,
  QueryFailedError,
  type Repository,
} from 'typeorm';
import { LockOrmEntity } from '../../locks/database/lock.orm-entity';
import type { RequestEntity } from '../domain/request.entity';
import { RequestMapper } from '../request.mapper';
import { RequestOrmEntity } from './request.orm-entity';
import type { RequestRepositoryPort } from './request.repository.port';
import { RequestAnswerOrmEntity } from './request-answer.orm-entity';

@Injectable()
export class RequestRepository implements RequestRepositoryPort {
  constructor(
    @InjectRepository(RequestOrmEntity)
    private readonly repository: Repository<RequestOrmEntity>,
    private readonly dataSource: DataSource,
    private readonly mapper: RequestMapper,
    private readonly outbox: OutboxService,
  ) {}

  async insert(request: RequestEntity): Promise<boolean> {
    try {
      await this.outbox.writeWithEvents([request], (manager) =>
        manager.getRepository(RequestOrmEntity).insert(this.mapper.toPersistence(request)),
      );
      return true;
    } catch (error) {
      if (isSecondWaiting(error)) return false;
      throw error;
    }
  }

  async edit(
    where: { id: string; ownerId: string },
    change: (request: RequestEntity) => void,
  ): Promise<Option<RequestEntity>> {
    const edited = await this.dataSource.transaction(async (manager) => {
      const row = await manager
        .getRepository(RequestOrmEntity)
        .findOne({ where, lock: { mode: 'pessimistic_write' } });
      if (!row) return null;
      const [request] = await this.withAnswers(manager, [row]);
      const now = new Date();
      const before = request.openUntil(now);
      change(request);
      await this.write(manager, request);
      const changesUntil = request.openUntil(now);
      // Only what this edit opened or ended: the rules may have been locked
      // again since, and an old request has no say in that.
      if (request.kind === 'change' && changesUntil !== before) {
        await manager
          .getRepository(LockOrmEntity)
          .update({ ownerId: request.ownerId }, { changesUntil });
      }
      return request;
    });
    if (!edited) return None;
    edited.clearEvents();
    await this.outbox.wake();
    return Some(edited);
  }

  async findWaiting(ownerId: string): Promise<RequestEntity | null> {
    return this.first({ where: { ownerId, status: 'waiting' } });
  }

  async findOpen(ownerId: string, now: Date): Promise<RequestEntity[]> {
    const rows = await this.repository.find({
      where: { ownerId, status: 'opened', endsAt: MoreThan(now), closedAt: IsNull() },
      order: { endsAt: 'DESC' },
    });
    return this.withAnswers(this.dataSource.manager, rows);
  }

  async findLatest(ownerId: string): Promise<RequestEntity | null> {
    return this.first({ where: { ownerId }, order: { createdAt: 'DESC' } });
  }

  private async write(manager: EntityManager, request: RequestEntity): Promise<void> {
    const row = this.mapper.toPersistence(request);
    await manager.getRepository(RequestOrmEntity).update({ id: row.id }, row);
    const answers = this.mapper.toAnswerRows(request);
    if (answers.length) {
      await manager
        .getRepository(RequestAnswerOrmEntity)
        .upsert(answers, ['requestId', 'guardianId']);
    }
    await this.outbox.stageEvents(manager, request.domainEvents);
  }

  private async first(
    options: Parameters<Repository<RequestOrmEntity>['findOne']>[0],
  ): Promise<RequestEntity | null> {
    const row = await this.repository.findOne(options);
    const [request] = await this.withAnswers(this.dataSource.manager, row ? [row] : []);
    return request ?? null;
  }

  private async withAnswers(
    manager: EntityManager,
    rows: RequestOrmEntity[],
  ): Promise<RequestEntity[]> {
    if (!rows.length) return [];
    const answers = await manager.getRepository(RequestAnswerOrmEntity).find({
      where: { requestId: In(rows.map(({ id }) => id)) },
      order: { answeredAt: 'ASC', guardianId: 'ASC' },
    });
    return rows.map((row) =>
      this.mapper.toDomain(
        row,
        answers.filter(({ requestId }) => requestId === row.id),
      ),
    );
  }
}

/** The unique index that keeps a person to one waiting request refused this one. */
function isSecondWaiting(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { constraint?: string }).constraint === 'UQ_request_owner_waiting'
  );
}
