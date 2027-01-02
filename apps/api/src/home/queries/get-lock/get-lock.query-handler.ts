import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { DeviceRepositoryPort } from '../../../devices/database/device.repository.port';
import { DEVICE_REPOSITORY } from '../../../devices/devices.di-tokens';
import type { GuardianRepositoryPort } from '../../../guardians/database/guardian.repository.port';
import type { GuardianDeviceRepositoryPort } from '../../../guardians/database/guardian-device.repository.port';
import type { GuardianEntity } from '../../../guardians/domain/guardian.entity';
import type { GuardianDevice } from '../../../guardians/domain/guardian-device.types';
import {
  GUARDIAN_DEVICE_REPOSITORY,
  GUARDIAN_REPOSITORY,
} from '../../../guardians/guardians.di-tokens';
import type { BlockRepositoryPort } from '../../../locks/database/block.repository.port';
import type { LockRepositoryPort } from '../../../locks/database/lock.repository.port';
import { BLOCK_REPOSITORY, LOCK_REPOSITORY } from '../../../locks/locks.di-tokens';
import type { RequestRepositoryPort } from '../../../requests/database/request.repository.port';
import { REQUEST_REPOSITORY } from '../../../requests/requests.di-tokens';
import type { GuardianDto, LockResponseDto } from '../../dtos/lock.response.dto';
import { toBlocks, toDevice, toFace, toLockState, toRequest } from '../../home.mapper';
import { GetLockQuery } from './get-lock.query';

@QueryHandler(GetLockQuery)
export class GetLockQueryHandler implements IQueryHandler<GetLockQuery, LockResponseDto> {
  constructor(
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
    @Inject(BLOCK_REPOSITORY) private readonly blocks: BlockRepositoryPort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(GUARDIAN_DEVICE_REPOSITORY) private readonly browsers: GuardianDeviceRepositoryPort,
    @Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort,
    @Inject(DEVICE_REPOSITORY) private readonly devices: DeviceRepositoryPort,
  ) {}

  async execute({ ownerId }: GetLockQuery): Promise<LockResponseDto> {
    const now = new Date();
    const [lock, blocks, guardians, open, latest, devices] = await Promise.all([
      this.locks.of(ownerId),
      this.blocks.findByOwner(ownerId),
      this.guardians.findByOwner(ownerId),
      this.requests.findOpen(ownerId, now),
      this.requests.findLatest(ownerId),
      this.devices.findByOwner(ownerId),
    ]);
    const browsers = await this.browsers.findByGuardians(guardians.map(({ id }) => id));
    return {
      ownerId,
      now,
      lock: toLockState(lock, now),
      blocks: toBlocks(blocks, open, now),
      guardians: guardians.map((guardian) =>
        toGuardian(
          guardian,
          browsers.filter(({ guardianId }) => guardianId === guardian.id),
          now,
        ),
      ),
      request: latest && toRequest(latest, now),
      devices: devices.map(toDevice),
    };
  }
}

function toGuardian(
  guardian: GuardianEntity,
  browsers: readonly GuardianDevice[],
  now: Date,
): GuardianDto {
  const byEmail = guardian.email ? 'email' : null;
  return {
    ...toFace(guardian),
    joinedAt: guardian.joinedAt,
    inviteExpiresAt: guardian.isInviteOpen(now) ? guardian.inviteExpiresAt : null,
    reach: browsers.some(({ hasPush }) => hasPush) ? 'push' : byEmail,
    browsers: browsers.map(({ label, lastSeenAt }) => ({ label, lastSeenAt })),
  };
}
