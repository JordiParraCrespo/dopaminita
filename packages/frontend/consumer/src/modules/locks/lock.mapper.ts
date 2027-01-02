import type {
  ActivityDto,
  BlockDto,
  DeviceDto,
  GuardianDto,
  LockResponseDto,
  RequestDto,
} from '@dopaminita/api-client';
import { ActivityEntity } from './activity.entity';
import {
  AnswerEntity,
  BlockEntity,
  DeviceEntity,
  GuardianBrowserEntity,
  GuardianEntity,
  LockEntity,
  RequestEntity,
} from './lock.entity';

const dateOrNull = (value: string | null): Date | null => (value === null ? null : new Date(value));

/** Below this, a difference between two clocks is the trip of the answer and not the clocks. */
const CLOCK_STEP = 5_000;

/**
 * How far this device's clock is from the server's. In steps, so that two
 * answers with nothing new in them are equal and no screen draws itself again.
 */
export function toClockLag(serverNow: string, deviceNow: number): number {
  return Math.round((Date.parse(serverNow) - deviceNow) / CLOCK_STEP) * CLOCK_STEP;
}

export function toBlock(data: BlockDto): BlockEntity {
  return new BlockEntity(
    data.id,
    data.name,
    data.service,
    data.domains,
    data.onPhone,
    dateOrNull(data.openUntil),
    data.openRequestId,
  );
}

export function toRequest(data: RequestDto): RequestEntity {
  return new RequestEntity(
    data.id,
    data.kind,
    data.status,
    data.blocks,
    data.minutes,
    data.reason,
    data.source,
    new Date(data.createdAt),
    data.answers.map(
      (answer) =>
        new AnswerEntity(
          answer.guardianId,
          answer.answer,
          answer.message,
          new Date(answer.answeredAt),
          dateOrNull(answer.pinUntil),
        ),
    ),
    dateOrNull(data.aloneAt),
    dateOrNull(data.nextNudgeAt),
    dateOrNull(data.openedAt),
    data.openedBy,
    dateOrNull(data.openUntil),
  );
}

export function toDevice(data: DeviceDto): DeviceEntity {
  return new DeviceEntity(data.id, data.kind, data.name, data.state, new Date(data.lastSeenAt));
}

export function toActivity(data: ActivityDto): ActivityEntity {
  return new ActivityEntity(data.id, data.type, data.data, new Date(data.createdAt));
}

function toGuardian(data: GuardianDto): GuardianEntity {
  return new GuardianEntity(
    data.id,
    data.name,
    data.character,
    dateOrNull(data.joinedAt),
    dateOrNull(data.inviteExpiresAt),
    data.reach,
    data.browsers.map(
      ({ label, lastSeenAt }) => new GuardianBrowserEntity(label, new Date(lastSeenAt)),
    ),
  );
}

export function toLock(data: LockResponseDto, deviceNow: number): LockEntity {
  return new LockEntity(
    data.ownerId,
    data.lock.isOn,
    dateOrNull(data.lock.lockedAt),
    dateOrNull(data.lock.changesUntil),
    data.blocks.map(toBlock),
    data.guardians.map(toGuardian),
    data.request && toRequest(data.request),
    data.devices.map(toDevice),
    toClockLag(data.now, deviceNow),
  );
}
