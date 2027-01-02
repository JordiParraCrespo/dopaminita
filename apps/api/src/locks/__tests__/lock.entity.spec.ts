import { describe, expect, it } from 'vitest';
import { LockEntity } from '../domain/lock.entity';

describe('LockEntity', () => {
  const now = new Date('2027-01-02T10:00:00Z');
  const minutes = (count: number) => new Date(now.getTime() + count * 60_000);
  const lock = (lockedAt: Date | null, changesUntil: Date | null) =>
    LockEntity.create({ id: 'owner', props: { lockedAt, changesUntil } });

  it('leaves everything open to change until the keys are handed over', () => {
    const untouched = LockEntity.untouched('owner');
    expect(untouched.isOn).toBe(false);
    expect(untouched.canLoosen(now)).toBe(true);
    expect(untouched.changesUntil(now)).toBeNull();
  });

  it('closes the moment a change window ends', () => {
    const open = lock(minutes(-60), minutes(15));
    expect(open.canLoosen(minutes(14))).toBe(true);
    expect(open.canLoosen(minutes(15))).toBe(false);
    expect(lock(minutes(-60), null).canLoosen(now)).toBe(false);
  });

  it('hands the keys over once, and ends a window when asked again', () => {
    const fresh = LockEntity.untouched('owner');
    fresh.handOverKeys(now);
    expect(fresh.lockedAt).toEqual(now);
    expect(fresh.domainEvents).toHaveLength(1);

    const open = lock(minutes(-60), minutes(15));
    open.handOverKeys(now);
    expect(open.lockedAt).toEqual(minutes(-60));
    expect(open.canLoosen(now)).toBe(false);
    // The guardians already had the keys, so there is nothing to tell them.
    expect(open.domainEvents).toHaveLength(0);
  });

  it('switches off once', () => {
    const open = lock(minutes(-60), minutes(15));
    open.turnOff(now);
    open.turnOff(now);
    expect(open.isOn).toBe(false);
    expect(open.domainEvents).toHaveLength(1);
  });
});
