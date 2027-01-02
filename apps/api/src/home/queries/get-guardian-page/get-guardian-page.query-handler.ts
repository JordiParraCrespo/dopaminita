import { Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ACTIVITY_REPOSITORY } from '../../../activity/activity.di-tokens';
import type { ActivityRepositoryPort } from '../../../activity/database/activity.repository.port';
import { toActivityDto } from '../../../activity/dtos/activity.response.dto';
import type { DeviceRepositoryPort } from '../../../devices/database/device.repository.port';
import { DEVICE_REPOSITORY } from '../../../devices/devices.di-tokens';
import type { GuardianRepositoryPort } from '../../../guardians/database/guardian.repository.port';
import { manifestPath } from '../../../guardians/domain/guardian-link.factory';
import { HAND_OFF, handOffUntil } from '../../../guardians/domain/hand-off.factory';
import { GUARDIAN_REPOSITORY } from '../../../guardians/guardians.di-tokens';
import type { BlockRepositoryPort } from '../../../locks/database/block.repository.port';
import type { LockRepositoryPort } from '../../../locks/database/lock.repository.port';
import type { KeyedHashPort } from '../../../locks/infrastructure/keyed-hash.port';
import { BLOCK_REPOSITORY, KEYED_HASH, LOCK_REPOSITORY } from '../../../locks/locks.di-tokens';
import type { RequestRepositoryPort } from '../../../requests/database/request.repository.port';
import { REQUEST_REPOSITORY } from '../../../requests/requests.di-tokens';
import type { UserRepositoryPort } from '../../../users/database/user.repository.port';
import { USER_REPOSITORY } from '../../../users/user.di-tokens';
import type { GuardianPageResponseDto } from '../../dtos/guardian-page.response.dto';
import { toBlocks, toDevice, toFace, toLockState, toRequest } from '../../home.mapper';
import { GetGuardianPageQuery } from './get-guardian-page.query';

const RECENT = 20;

@QueryHandler(GetGuardianPageQuery)
export class GetGuardianPageQueryHandler
  implements IQueryHandler<GetGuardianPageQuery, GuardianPageResponseDto>
{
  constructor(
    @Inject(LOCK_REPOSITORY) private readonly locks: LockRepositoryPort,
    @Inject(BLOCK_REPOSITORY) private readonly blocks: BlockRepositoryPort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort,
    @Inject(DEVICE_REPOSITORY) private readonly devices: DeviceRepositoryPort,
    @Inject(ACTIVITY_REPOSITORY) private readonly activity: ActivityRepositoryPort,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(KEYED_HASH) private readonly hashes: KeyedHashPort,
    private readonly config: ConfigService,
  ) {}

  async execute({ seated }: GetGuardianPageQuery): Promise<GuardianPageResponseDto> {
    const now = new Date();
    const { guardian, device } = seated;
    const { ownerId, locale, email } = guardian;
    const [lock, blocks, guardians, open, latest, devices, activity, owner] = await Promise.all([
      this.locks.of(ownerId),
      this.blocks.findByOwner(ownerId),
      this.guardians.findByOwner(ownerId),
      this.requests.findOpen(ownerId, now),
      this.requests.findLatest(ownerId),
      this.devices.findByOwner(ownerId),
      this.activity.findNewest(ownerId, RECENT),
      this.users.findOneById(ownerId),
    ]);
    const code = this.hashes.sign(HAND_OFF, guardian.id, handOffUntil(now));
    return {
      now,
      guardian: { ...toFace(guardian), locale, email, hasPush: device.hasPush },
      ownerName: owner.isSome() ? owner.unwrap().firstName : '',
      lock: toLockState(lock, now),
      blocks: toBlocks(blocks, open, now),
      request: latest && toRequest(latest, now),
      guardians: guardians.filter(({ isActive }) => isActive).map(toFace),
      devices: devices.map(toDevice),
      activity: activity.map(toActivityDto),
      pushKey: this.config.get<string>('push.publicKey') ?? null,
      manifest: manifestPath(guardian.id, code),
    };
  }
}
