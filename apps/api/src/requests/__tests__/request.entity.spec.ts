import { LOCK_LIMITS } from '@dopaminita/shared';
import { describe, expect, it } from 'vitest';
import { createPin } from '../domain/pin.factory';
import { type Answer, type AskProps, RequestEntity } from '../domain/request.entity';

const now = new Date('2027-01-02T10:00:00Z');
const later = (minutes: number) => new Date(now.getTime() + minutes * 60_000);
const mum = { id: 'mum', name: 'Mum', character: 'bruna' } as const;
const nil = { id: 'nil', name: 'Nil', character: 'nil' } as const;

const ask = (more: Partial<AskProps> = {}) =>
  RequestEntity.ask(
    {
      ownerId: 'owner',
      kind: 'open',
      blocks: [{ id: 'block', name: 'X', service: 'x' }],
      minutes: 30,
      reason: '',
      source: 'web',
      ...more,
    },
    now,
  );
const pinIs = (hash: string) => (answer: Answer) => answer.pinHash === hash;
const nobody = () => undefined;
const moves = (request: RequestEntity) =>
  request.domainEvents.map((event) => (event as unknown as { move: string }).move);

describe('RequestEntity', () => {
  it('asks for a quarter of an hour to change the rules, whatever was sent', () => {
    const request = ask({ kind: 'change', blocks: [], minutes: 60 });
    expect(request.getProps().minutes).toBe(LOCK_LIMITS.CHANGE_MINUTES);
  });

  it('refuses to ask for nothing', () => {
    expect(() => ask({ blocks: [] })).toThrow('names something to open');
  });

  it('is open from the PIN until the minute its time ends', () => {
    const request = ask();
    request.approve(mum, 'hash', now);
    expect(request.openUntil(now)).toBeNull();
    request.tryPin(pinIs('hash'), () => mum, later(2));
    expect(request.openUntil(later(31))).toEqual(later(32));
    expect(request.openUntil(later(32))).toBeNull();
    expect(moves(request)).toEqual(['created', 'approved', 'opened']);
  });

  it('opens with any of the PINs that were given', () => {
    const request = ask();
    request.approve(mum, 'hers', now);
    request.approve(nil, 'his', now);
    expect(request.tryPin(pinIs('his'), nobody, now)).toEqual({ result: 'opened' });
  });

  it('gives a PIN ten minutes, to the second', () => {
    const request = ask();
    request.approve(mum, 'hash', now);
    expect(request.hasLivePin(later(9.99))).toBe(true);
    expect(request.hasLivePin(later(10))).toBe(false);
    expect(request.tryPin(pinIs('hash'), nobody, later(10))).toEqual({ result: 'no-pin' });
  });

  it('starts the guesses again with a new PIN, and not with an old one', () => {
    const request = ask();
    request.approve(mum, 'hash', now);
    const miss = () => request.tryPin(() => false, nobody, now);
    for (const attemptsLeft of [4, 3, 2, 1, 0])
      expect(miss()).toEqual({ result: 'wrong', attemptsLeft });
    expect(miss()).toEqual({ result: 'no-pin' });
    request.approve(mum, 'next', now);
    expect(miss()).toEqual({ result: 'wrong', attemptsLeft: 4 });
  });

  it('tells of a yes once, however many PINs it takes', () => {
    const request = ask();
    request.approve(mum, 'first', now);
    request.approve(mum, 'second', now);
    expect(moves(request)).toEqual(['created', 'approved']);
    expect(request.answers).toHaveLength(1);
  });

  it('ends when everyone who is a guardian now has said no', () => {
    const request = ask();
    request.decline(mum, '', ['mum', 'nil'], now);
    expect(request.status).toBe('waiting');
    // Nil left in the meantime: Mum is everyone there is.
    request.decline(mum, 'really', ['mum'], now);
    expect(request.status).toBe('declined');
    expect(request.approve(nil, 'hash', now)).toBe(false);
    expect(request.decline(nil, '', ['mum'], now)).toBe(false);
  });

  it('opens on its own after a day, unless there is a no', () => {
    const day = 24 * 60;
    const silent = ask();
    expect(silent.aloneAt).toEqual(later(day));
    expect(silent.openAlone(later(day - 1))).toBe(false);
    expect(silent.openAlone(later(day))).toBe(true);
    expect(silent.aloneAt).toBeNull();

    const refused = ask();
    refused.decline(mum, '', ['mum', 'nil'], now);
    expect(refused.openAlone(later(day))).toBe(false);
    // A yes after the no is an answer too, and there is no other left.
    refused.approve(mum, 'hash', now);
    expect(refused.openAlone(later(day))).toBe(true);
  });

  it('locks again once, and only what is open', () => {
    const request = ask();
    expect(request.close(now)).toBe(false);
    request.approve(mum, 'hash', now);
    request.tryPin(pinIs('hash'), nobody, now);
    expect(request.close(later(5))).toBe(true);
    expect(request.close(later(6))).toBe(false);
    expect(request.openUntil(later(5))).toBeNull();
  });

  it('may be taken back while it waits', () => {
    const request = ask();
    expect(request.cancel(now)).toBe(true);
    expect(request.cancel(now)).toBe(false);
    expect(request.nudge(later(60))).toBe(false);
  });

  it('reminds ten minutes after asking, and ten after that', () => {
    const request = ask();
    expect(request.nudge(later(9))).toBe(false);
    expect(request.nextNudgeAt(later(9))).toEqual(later(10));
    expect(request.nudge(later(10))).toBe(true);
    expect(request.nudge(later(19))).toBe(false);
    expect(request.nudge(later(20))).toBe(true);
  });
});

describe('createPin', () => {
  it('has four digits, zeros in front included', () => {
    const pins = Array.from({ length: 2000 }, createPin);
    for (const pin of pins) expect(pin).toMatch(/^\d{4}$/);
    expect(pins.some((pin) => pin.startsWith('0'))).toBe(true);
    expect(new Set(pins).size).toBeGreaterThan(1500);
  });
});
