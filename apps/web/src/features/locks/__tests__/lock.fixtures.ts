import type { BlockDto, GuardianDto, LockResponseDto, RequestDto } from '@dopaminita/api-client';
import { type LockEntity, toLock } from '@dopaminita/frontend-consumer';

export const NOW = new Date('2027-01-02T10:00:00.000Z');
export const at = (minutes: number): Date => new Date(NOW.getTime() + minutes * 60_000);
const iso = (minutes: number): string => at(minutes).toISOString();

export function guardianDto(change: Partial<GuardianDto> = {}): GuardianDto {
  return {
    id: 'mum',
    name: 'Mum',
    character: 'bruna',
    joinedAt: iso(-600),
    inviteExpiresAt: null,
    reach: 'push',
    browsers: [{ label: 'Safari (iPhone)', lastSeenAt: iso(-5) }],
    ...change,
  };
}

export function requestDto(change: Partial<RequestDto> = {}): RequestDto {
  return {
    id: 'request',
    kind: 'open',
    status: 'waiting',
    blocks: [{ id: 'x', name: 'X', service: 'x' }],
    minutes: 30,
    reason: 'News',
    source: 'web',
    createdAt: iso(-1),
    answers: [],
    aloneAt: iso(1439),
    nextNudgeAt: iso(9),
    openedAt: null,
    openedBy: null,
    openUntil: null,
    ...change,
  };
}

const block = (id: string, name: string, change: Partial<BlockDto> = {}): BlockDto => ({
  id,
  name,
  service: id === 'x' ? 'x' : 'custom',
  domains: [`${id}.com`],
  onPhone: false,
  openUntil: null,
  openRequestId: null,
  ...change,
});

/** A lock with X and News behind it, as the API answers it at ten o'clock. */
export function lock(
  change: Partial<LockResponseDto> = {},
  blocks: Record<string, Partial<BlockDto>> = {},
): LockEntity {
  const data: LockResponseDto = {
    ownerId: '0b6f2c1e-3d47-4f0a-9a53-5f0c6f1f2a11',
    now: iso(0),
    lock: { isOn: true, lockedAt: iso(-60), changesUntil: null },
    blocks: [block('x', 'X', blocks.x), block('news', 'News', blocks.news)],
    guardians: [guardianDto()],
    request: null,
    devices: [],
    ...change,
  };
  return toLock(data, NOW.getTime());
}
