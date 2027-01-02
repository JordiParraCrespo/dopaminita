import { OutboxService } from '@dopaminita/backend-ddd';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { None, type Option, Some } from 'oxide.ts';
import { DataSource, type EntityManager, type FindOptionsWhere, type Repository } from 'typeorm';
import type { GuardianEntity } from '../domain/guardian.entity';
import { GuardianMapper } from '../guardian.mapper';
import { GuardianOrmEntity } from './guardian.orm-entity';
import type { GuardianRepositoryPort, NewSeat } from './guardian.repository.port';
import { GuardianDeviceOrmEntity } from './guardian-device.orm-entity';

@Injectable()
export class GuardianRepository implements GuardianRepositoryPort {
  constructor(
    @InjectRepository(GuardianOrmEntity)
    private readonly repository: Repository<GuardianOrmEntity>,
    private readonly dataSource: DataSource,
    private readonly mapper: GuardianMapper,
    private readonly outbox: OutboxService,
  ) {}

  async insertWithin(guardian: GuardianEntity, cap: number): Promise<boolean> {
    const { ownerId } = guardian;
    const inserted = await this.dataSource.transaction(async (manager) => {
      // Counting and inserting are one step per person, or two requests at once
      // both find the last free place.
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`guardian:${ownerId}`]);
      const guardians = manager.getRepository(GuardianOrmEntity);
      if ((await guardians.countBy({ ownerId })) >= cap) return false;
      await guardians.insert(this.mapper.toPersistence(guardian));
      await this.outbox.stageEvents(manager, guardian.domainEvents);
      return true;
    });
    guardian.clearEvents();
    if (inserted) await this.outbox.wake();
    return inserted;
  }

  async save(guardian: GuardianEntity): Promise<void> {
    await this.outbox.writeWithEvents([guardian], (manager) =>
      manager
        .getRepository(GuardianOrmEntity)
        .update({ id: guardian.id }, this.mapper.toPersistence(guardian)),
    );
  }

  async delete(guardian: GuardianEntity): Promise<void> {
    await this.outbox.writeWithEvents([guardian], (manager) =>
      manager.getRepository(GuardianOrmEntity).delete({ id: guardian.id }),
    );
  }

  async findByOwner(ownerId: string): Promise<GuardianEntity[]> {
    const rows = await this.repository.find({
      where: { ownerId },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return rows.map((row) => this.mapper.toDomain(row));
  }

  findOne(id: string): Promise<Option<GuardianEntity>> {
    return this.findBy({ id });
  }

  findByInvite(inviteHash: string): Promise<Option<GuardianEntity>> {
    return this.findBy({ inviteHash });
  }

  seatInvited(
    inviteHash: string,
    { tokenHash, label }: NewSeat,
    accept: (guardian: GuardianEntity) => void,
  ): Promise<Option<GuardianEntity>> {
    return this.dataSource.transaction(async (manager) => {
      const guardian = await this.lock(manager, { inviteHash });
      if (!guardian) return None;
      accept(guardian);
      await this.keep(manager, guardian);
      await manager
        .getRepository(GuardianDeviceOrmEntity)
        .insert({ guardianId: guardian.id, tokenHash, label, inviteHash });
      return Some(guardian);
    });
  }

  async letIn(
    guardianId: string,
    deviceId: string,
    arrive: (guardian: GuardianEntity) => void,
  ): Promise<boolean> {
    const isIn = await this.dataSource.transaction(async (manager) => {
      // The browser is read once the guardian is ours: a page asks for several
      // things at once, and each of them arrives.
      const guardian = await this.lock(manager, { id: guardianId });
      const devices = manager.getRepository(GuardianDeviceOrmEntity);
      const device = await devices.findOneBy({ id: deviceId, guardianId });
      if (!guardian || !device) return false;
      const { inviteHash } = device;
      if (!inviteHash) return true;
      if (guardian.inviteHash !== inviteHash) return false;
      arrive(guardian);
      await this.keep(manager, guardian);
      await devices.update({ id: deviceId }, { inviteHash: null });
      await devices.delete({ guardianId, inviteHash });
      return true;
    });
    if (isIn) await this.outbox.wake();
    return isIn;
  }

  /** The guardian, whom nobody else can change until the transaction ends. */
  private async lock(
    manager: EntityManager,
    where: FindOptionsWhere<GuardianOrmEntity>,
  ): Promise<GuardianEntity | null> {
    const row = await manager
      .getRepository(GuardianOrmEntity)
      .findOne({ where, lock: { mode: 'pessimistic_write' } });
    return row && this.mapper.toDomain(row);
  }

  private async keep(manager: EntityManager, guardian: GuardianEntity): Promise<void> {
    await manager
      .getRepository(GuardianOrmEntity)
      .update({ id: guardian.id }, this.mapper.toPersistence(guardian));
    await this.outbox.stageEvents(manager, guardian.domainEvents);
    guardian.clearEvents();
  }

  private async findBy(
    where: FindOptionsWhere<GuardianOrmEntity>,
  ): Promise<Option<GuardianEntity>> {
    const row = await this.repository.findOneBy(where);
    return row ? Some(this.mapper.toDomain(row)) : None;
  }
}
