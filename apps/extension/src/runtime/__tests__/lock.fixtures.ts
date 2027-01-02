import type { BlockDto, GuardianDto, LockResponseDto, RequestDto } from '@dopaminita/api-client';
import type { Snapshot } from '@/runtime/items';

/** What the server's clock says when the lock is read. */
export const NOW = new Date('2027-01-02T10:00:00.000Z');
export const MINUTE = 60_000;
export const at = (minutes: number): Date => new Date(NOW.getTime() + minutes * MINUTE);
export const iso = (minutes: number): string => at(minutes).toISOString();

export const OWNER = '0b6f2c1e-3d47-4f0a-9a53-5f0c6f1f2a11';
export const SOMEBODY_ELSE = '9c1d7a52-0c55-4c8e-8f0b-4a8f3c2b6d22';

export const xBlock = (change: Partial<BlockDto> = {}): BlockDto => ({
  id: 'x',
  name: 'X',
  service: 'x',
  domains: ['x.com', 'twitter.com'],
  onPhone: false,
  openUntil: null,
  openRequestId: null,
  ...change,
});

export const newsBlock = (change: Partial<BlockDto> = {}): BlockDto =>
  xBlock({ id: 'news', name: 'News', service: 'custom', domains: ['marca.com'], ...change });

export const guardianDto = (change: Partial<GuardianDto> = {}): GuardianDto => ({
  id: 'mum',
  name: 'Mum',
  character: 'bruna',
  joinedAt: iso(-600),
  inviteExpiresAt: null,
  reach: 'push',
  browsers: [],
  ...change,
});

export const requestDto = (change: Partial<RequestDto> = {}): RequestDto => ({
  id: 'request',
  kind: 'open',
  status: 'waiting',
  blocks: [{ id: 'x', name: 'X', service: 'x' }],
  minutes: 15,
  reason: '',
  source: 'chrome',
  createdAt: iso(-1),
  answers: [],
  aloneAt: iso(1439),
  nextNudgeAt: iso(9),
  openedAt: null,
  openedBy: null,
  openUntil: null,
  ...change,
});

export const answer = (
  kind: 'yes' | 'no',
  change: Partial<RequestDto['answers'][number]> = {},
): RequestDto['answers'][number] => ({
  guardianId: 'mum',
  answer: kind,
  message: '',
  answeredAt: NOW.toISOString(),
  pinUntil: kind === 'yes' ? iso(10) : null,
  ...change,
});

/** A lock with X and News behind it and Mum holding the key, as the API answers it at ten o'clock. */
export const lockDto = (change: Partial<LockResponseDto> = {}): LockResponseDto => ({
  ownerId: OWNER,
  now: iso(0),
  lock: { isOn: true, lockedAt: iso(-60), changesUntil: null },
  blocks: [xBlock(), newsBlock()],
  guardians: [guardianDto()],
  request: null,
  devices: [],
  ...change,
});

/** The same, as the extension keeps it: read by a computer whose clock is right. */
export const kept = (change: Partial<LockResponseDto> = {}): Snapshot => ({
  readAt: NOW.getTime(),
  lock: lockDto(change),
});
