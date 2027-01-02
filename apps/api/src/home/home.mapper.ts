import type { DeviceEntity } from '../devices/domain/device.entity';
import type { GuardianEntity } from '../guardians/domain/guardian.entity';
import type { BlockEntity } from '../locks/domain/block.entity';
import type { LockEntity } from '../locks/domain/lock.entity';
import type { RequestEntity } from '../requests/domain/request.entity';
import type {
  BlockDto,
  DeviceDto,
  GuardianFaceDto,
  LockStateDto,
  RequestDto,
} from './dtos/lock-parts.response.dto';

export function toLockState(lock: LockEntity, now: Date): LockStateDto {
  const { isOn, lockedAt } = lock;
  return { isOn, lockedAt, changesUntil: lock.changesUntil(now) };
}

/** Each block with the request that keeps it open the longest, if any does. */
export function toBlocks(
  blocks: readonly BlockEntity[],
  open: readonly RequestEntity[],
  now: Date,
): BlockDto[] {
  const longest = new Map<string, { until: Date; requestId: string }>();
  for (const request of open) {
    const until = request.openUntil(now);
    if (!until) continue;
    for (const { id } of request.blocks) {
      const known = longest.get(id);
      if (!known || known.until < until) longest.set(id, { until, requestId: request.id });
    }
  }
  return blocks.map(({ id, name, service, domains, onPhone }) => ({
    id,
    name,
    service,
    domains: [...domains],
    onPhone,
    openUntil: longest.get(id)?.until ?? null,
    openRequestId: longest.get(id)?.requestId ?? null,
  }));
}

export function toRequest(request: RequestEntity, now: Date): RequestDto {
  const { kind, status, blocks, minutes, reason, source, openedAt, openedBy } = request.getProps();
  return {
    id: request.id,
    kind,
    status,
    blocks,
    minutes,
    reason,
    source,
    createdAt: request.createdAt,
    answers: request.answers.map((answer) => ({
      guardianId: answer.guardianId,
      answer: answer.answer,
      message: answer.message,
      answeredAt: answer.answeredAt,
      pinUntil:
        request.isWaiting && answer.pinExpiresAt && answer.pinExpiresAt > now
          ? answer.pinExpiresAt
          : null,
    })),
    aloneAt: request.aloneAt,
    nextNudgeAt: request.isWaiting ? request.nextNudgeAt(now) : null,
    openedAt,
    openedBy,
    openUntil: request.openUntil(now),
  };
}

export function toDevice(device: DeviceEntity): DeviceDto {
  const { kind, name, lastSeenAt } = device.getProps();
  return { id: device.id, kind, name, state: device.state, lastSeenAt };
}

export function toFace({ id, name, character }: GuardianEntity): GuardianFaceDto {
  return { id, name, character };
}
