import type { LockResponseDto } from '@dopaminita/api-client';
import { describe, expect, it } from 'vitest';
import { toLock } from '../lock.mapper';
import { at, guardianDto, lockDto, NOW, requestDto } from './lock.fixtures';

const lockOf = (change?: Partial<LockResponseDto>) => toLock(lockDto(change), NOW.getTime());
const [x, news] = lockDto().blocks;
const open = (minutes: number) => at(minutes).toISOString();

describe('what a lock keeps shut', () => {
  it('is every site of every block, each once', () => {
    expect(lockOf().lockedDomains(NOW)).toEqual(['x.com', 'twitter.com', 'news.example.com']);
  });

  it('is nothing before the keys are handed over, even with a time left open', () => {
    const lock = lockOf({
      lock: { isOn: false, lockedAt: null, changesUntil: null },
      blocks: [{ ...x, openUntil: open(5) }],
    });
    expect(lock.lockedDomains(NOW)).toEqual([]);
    expect(lock.openBlocks(NOW)).toEqual([]);
  });

  it('is nothing when nothing was chosen', () => {
    expect(lockOf({ blocks: [] }).lockedDomains(NOW)).toEqual([]);
  });

  it('keeps a site shut while another block that covers it is', () => {
    const lock = lockOf({ blocks: [{ ...x, openUntil: open(5) }, news] });
    expect(lock.lockedDomains(NOW)).toEqual(['news.example.com', 'x.com']);
  });

  it('shuts again at the minute the time ends', () => {
    const lock = lockOf({ blocks: [{ ...x, openUntil: open(5) }] });
    expect(lock.openBlocks(at(4)).map(({ id }) => id)).toEqual(['x']);
    expect(lock.lockedDomains(at(4))).toEqual([]);
    expect(lock.openBlocks(at(5))).toEqual([]);
    expect(lock.lockedDomains(at(5))).toEqual(['x.com', 'twitter.com']);
  });
});

describe('what is open', () => {
  const opened = (requestId: string, minutes: number) => ({
    openUntil: open(minutes),
    openRequestId: requestId,
  });

  it('is told by the request that opened it', () => {
    const both = lockOf({
      blocks: [
        { ...x, ...opened('ask', 30) },
        { ...news, ...opened('ask', 30) },
      ],
    }).openSpells(NOW);
    expect(both).toHaveLength(1);
    expect(both[0]).toMatchObject({ requestId: 'ask', until: at(30) });
    expect(both[0].blocks.map(({ id }) => id)).toEqual(['x', 'news']);
  });

  it('keeps two requests apart, and drops each as its time ends', () => {
    const lock = lockOf({
      blocks: [
        { ...x, ...opened('first', 60) },
        { ...news, ...opened('second', 15) },
      ],
    });
    expect(lock.openSpells(NOW).map(({ requestId }) => requestId)).toEqual(['first', 'second']);
    expect(lock.openSpells(at(15)).map(({ requestId }) => requestId)).toEqual(['first']);
    expect(lock.openSpells(at(60))).toEqual([]);
  });

  it('is nothing while everything is locked', () => {
    expect(lockOf().openSpells(NOW)).toEqual([]);
  });
});

describe('the next moment something changes by itself', () => {
  it('is the first thing to lock again', () => {
    const lock = lockOf({
      lock: { isOn: true, lockedAt: null, changesUntil: open(15) },
      blocks: [
        { ...x, openUntil: open(30) },
        { ...news, openUntil: open(10) },
      ],
    });
    expect(lock.nextChange(NOW)).toEqual(at(10));
    expect(lock.nextChange(at(10))).toEqual(at(15));
    expect(lock.nextChange(at(20))).toEqual(at(30));
  });

  it('is never when nothing is open', () => {
    expect(lockOf().nextChange(NOW)).toBeNull();
    expect(lockOf({ blocks: [{ ...x, openUntil: open(-1) }] }).nextChange(NOW)).toBeNull();
  });
});

describe('the rules', () => {
  it('are loose before the lock is on, and for as long as a guardian said', () => {
    const on = (changesUntil: string | null) =>
      lockOf({ lock: { isOn: true, lockedAt: null, changesUntil } });
    expect(lockOf({ lock: { isOn: false, lockedAt: null, changesUntil: null } }).isLoose(NOW)).toBe(
      true,
    );
    expect(on(null).isLoose(NOW)).toBe(false);
    expect(on(open(15)).isLoose(at(14))).toBe(true);
    expect(on(open(15)).isLoose(at(15))).toBe(false);
  });

  it('can be handed over with something blocked and somebody who accepted', () => {
    const invited = guardianDto({ id: 'nil', joinedAt: null, inviteExpiresAt: open(10) });
    expect(lockOf().canHandOver).toBe(true);
    expect(lockOf({ blocks: [] }).canHandOver).toBe(false);
    expect(lockOf({ guardians: [] }).canHandOver).toBe(false);
    expect(lockOf({ guardians: [invited] }).canHandOver).toBe(false);
    expect(lockOf({ guardians: [invited, guardianDto()] }).holders).toHaveLength(1);
  });
});

describe('an invitation', () => {
  it('works until its last minute, and not once it was used', () => {
    const [waiting, used] = lockOf({
      guardians: [
        guardianDto({ joinedAt: null, inviteExpiresAt: open(10) }),
        guardianDto({ id: 'used' }),
      ],
    }).guardians;
    expect(waiting.hasOpenInvite(at(9))).toBe(true);
    expect(waiting.hasOpenInvite(at(10))).toBe(false);
    expect(used.hasOpenInvite(NOW)).toBe(false);
  });
});

describe('a request', () => {
  const answer = (guardianId: string, pinUntil: string | null) => ({
    guardianId,
    answer: pinUntil ? ('yes' as const) : ('no' as const),
    message: '',
    answeredAt: open(0),
    pinUntil,
  });
  const requestOf = (change?: Parameters<typeof requestDto>[0]) => {
    const { request } = lockOf({ request: requestDto(change) });
    if (!request) throw new Error('no request');
    return request;
  };

  it('has the PINs that are still good, and none once it is over', () => {
    const answers = [answer('mum', open(10)), answer('nil', open(2)), answer('laia', null)];
    const waiting = requestOf({ answers });
    expect(waiting.pins(NOW).map(({ guardianId }) => guardianId)).toEqual(['mum', 'nil']);
    expect(waiting.pins(at(5)).map(({ guardianId }) => guardianId)).toEqual(['mum']);
    expect(waiting.pins(at(10))).toEqual([]);
    expect(requestOf({ answers, status: 'cancelled' }).pins(NOW)).toEqual([]);
  });

  it('can be opened alone from its hour on, unless somebody said no', () => {
    expect(requestOf().canOpenAlone(at(1438))).toBe(false);
    expect(requestOf().canOpenAlone(at(1439))).toBe(true);
    expect(requestOf({ aloneAt: null }).canOpenAlone(at(5000))).toBe(false);
  });

  it('can be nudged once a while has passed, and only while it waits', () => {
    expect(requestOf().canNudge(at(8))).toBe(false);
    expect(requestOf().canNudge(at(9))).toBe(true);
    expect(requestOf({ nextNudgeAt: null }).canNudge(NOW)).toBe(true);
    expect(requestOf({ nextNudgeAt: null, status: 'opened' }).canNudge(NOW)).toBe(false);
  });

  it('is open until its time ends', () => {
    const opened = requestOf({ status: 'opened', openUntil: open(30) });
    expect(opened.isOpen(at(29))).toBe(true);
    expect(opened.isOpen(at(30))).toBe(false);
    expect(requestOf().isOpen(NOW)).toBe(false);
  });
});

describe('a clock that is wrong', () => {
  it('is corrected by what the server says the time is', () => {
    const slow = toLock(lockDto(), at(-3).getTime());
    expect(slow.clockLag).toBe(3 * 60_000);
    const fast = toLock(lockDto(), at(2).getTime());
    expect(fast.clockLag).toBe(-2 * 60_000);
  });

  it('is left alone for the moment an answer takes to arrive', () => {
    expect(toLock(lockDto(), NOW.getTime() + 900).clockLag + 0).toBe(0);
  });
});
