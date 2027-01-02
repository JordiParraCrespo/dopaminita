import type { PushSubscriptionInput } from '@dopaminita/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, type Repository } from 'typeorm';
import type { GuardianDevice, PushTarget } from '../domain/guardian-device.types';
import type { NewSeat } from './guardian.repository.port';
import { GuardianDeviceOrmEntity } from './guardian-device.orm-entity';
import type { GuardianDeviceRepositoryPort } from './guardian-device.repository.port';

/** A page that is open asks every few seconds; being here is worth a write only now and then. */
const VISIT_EVERY_MS = 10 * 60 * 1000;

const NO_PUSH = { pushEndpoint: null, pushP256dh: null, pushAuth: null };

@Injectable()
export class GuardianDeviceRepository implements GuardianDeviceRepositoryPort {
  constructor(
    @InjectRepository(GuardianDeviceOrmEntity)
    private readonly repository: Repository<GuardianDeviceOrmEntity>,
  ) {}

  async seat(guardianId: string, { tokenHash, label }: NewSeat): Promise<void> {
    await this.repository.insert({ guardianId, tokenHash, label });
  }

  async visit(guardianId: string, tokenHash: string, now: Date): Promise<GuardianDevice | null> {
    const row = await this.repository.findOneBy({ guardianId, tokenHash });
    if (!row) return null;
    if (now.getTime() - row.lastSeenAt.getTime() > VISIT_EVERY_MS) {
      await this.repository.update({ id: row.id }, { lastSeenAt: now });
      row.lastSeenAt = now;
    }
    return toDevice(row);
  }

  async findByGuardians(guardianIds: readonly string[]): Promise<GuardianDevice[]> {
    if (!guardianIds.length) return [];
    const rows = await this.repository.find({
      where: { guardianId: In([...guardianIds]), inviteHash: IsNull() },
      order: { lastSeenAt: 'DESC', id: 'ASC' },
    });
    return rows.map(toDevice);
  }

  async savePush(
    deviceId: string,
    guardianId: string,
    { endpoint, keys }: PushSubscriptionInput,
  ): Promise<void> {
    // A browser that was seated twice has one subscription, and it would ring twice.
    await this.repository.update(
      { guardianId, pushEndpoint: endpoint, id: Not(deviceId) },
      NO_PUSH,
    );
    await this.repository.update(
      { id: deviceId },
      { pushEndpoint: endpoint, pushP256dh: keys.p256dh, pushAuth: keys.auth },
    );
  }

  async forgetPush(deviceId: string): Promise<void> {
    await this.repository.update({ id: deviceId }, NO_PUSH);
  }

  async findPushTargets(guardianId: string): Promise<PushTarget[]> {
    const rows = await this.repository.findBy({ guardianId, pushEndpoint: Not(IsNull()) });
    return rows.flatMap(({ id, pushEndpoint, pushP256dh, pushAuth }) =>
      pushEndpoint && pushP256dh && pushAuth
        ? [{ deviceId: id, endpoint: pushEndpoint, p256dh: pushP256dh, auth: pushAuth }]
        : [],
    );
  }
}

function toDevice(row: GuardianDeviceOrmEntity): GuardianDevice {
  const { id, guardianId, label, lastSeenAt } = row;
  const hasPush = row.pushEndpoint !== null;
  return { id, guardianId, label, lastSeenAt, hasPush, hasArrived: row.inviteHash === null };
}
