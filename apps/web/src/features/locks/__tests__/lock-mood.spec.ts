import type { LockEntity } from '@dopaminita/frontend-consumer';
import type { LockWords } from '@dopaminita/frontend-web';
import type { TFunction } from 'i18next';
import { expect, it } from 'vitest';
import { lockMood } from '@/features/locks/lib/lock-mood';
import { at, lock, NOW, requestDto } from './lock.fixtures';

const t = ((key: string, values?: { things?: string }) =>
  values?.things ? `${key}: ${values.things}` : key) as unknown as TFunction;
const words = { all: (names: readonly string[]) => names.join('+') } as LockWords;
const mood = (entity: LockEntity) => lockMood(entity, NOW, t, words);

const open = (minutes: number) => ({
  openUntil: at(minutes).toISOString(),
  openRequestId: 'request',
});

it('follows the lock from its first day to the next request', () => {
  const states = [
    lock({ lock: { isOn: false, lockedAt: null, changesUntil: null } }),
    lock(),
    lock({ request: requestDto() }),
    lock({
      request: requestDto({
        answers: [
          {
            guardianId: 'mum',
            answer: 'yes',
            message: '',
            answeredAt: NOW.toISOString(),
            pinUntil: at(5).toISOString(),
          },
        ],
      }),
    }),
    lock({}, { x: open(15) }),
    lock({}, { x: open(15), news: open(3) }),
    lock({
      lock: { isOn: true, lockedAt: NOW.toISOString(), changesUntil: at(9).toISOString() },
    }),
  ];

  expect(states.map(mood)).toEqual([
    { mood: 'ask', status: 'lock.status.setup' },
    { mood: 'guard', status: 'lock.status.guard' },
    { mood: 'wait', status: 'lock.status.waiting' },
    { mood: 'wait', status: 'lock.status.pin' },
    { mood: 'open', status: 'lock.status.open: X' },
    { mood: 'open', status: 'lock.status.open: X+News' },
    { mood: 'open', status: 'lock.status.change' },
  ]);
});

it('is on guard again the moment the time is up, before the server says so', () => {
  expect(mood(lock({}, { x: open(0) }))).toEqual({ mood: 'guard', status: 'lock.status.guard' });
});

it('tells of a request before it tells of what is still open from the last one', () => {
  expect(mood(lock({ request: requestDto() }, { x: open(15) })).mood).toBe('wait');
});
