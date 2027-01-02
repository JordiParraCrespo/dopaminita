import type { GuardianDto, LockResponseDto, RequestDto } from '@dopaminita/api-client';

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
    browsers: [{ label: 'Safari on iPhone', lastSeenAt: iso(-5) }],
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

export function lockDto(change: Partial<LockResponseDto> = {}): LockResponseDto {
  return {
    ownerId: '0b6f2c1e-3d47-4f0a-9a53-5f0c6f1f2a11',
    now: iso(0),
    lock: { isOn: true, lockedAt: iso(-60), changesUntil: null },
    blocks: [
      {
        id: 'x',
        name: 'X',
        service: 'x',
        domains: ['x.com', 'twitter.com'],
        onPhone: true,
        openUntil: null,
        openRequestId: null,
      },
      {
        id: 'news',
        name: 'News',
        service: 'custom',
        domains: ['news.example.com', 'x.com'],
        onPhone: false,
        openUntil: null,
        openRequestId: null,
      },
    ],
    guardians: [guardianDto()],
    request: null,
    devices: [{ id: 'chrome', kind: 'chrome', name: 'Chrome', state: 'on', lastSeenAt: iso(-2) }],
    ...change,
  };
}
