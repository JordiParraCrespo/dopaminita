import { describe, expect, it } from 'vitest';
import { DeviceEntity, type DeviceRegistration } from '../domain/device.entity';

const now = new Date('2027-01-02T10:00:00Z');
const later = new Date('2027-01-02T12:00:00Z');
const registration: DeviceRegistration = {
  kind: 'iphone',
  name: 'iPhone',
  installId: 'install',
  goodbyeHash: 'hash',
  protection: 'on',
  version: '1',
};
const moves = (device: DeviceEntity) =>
  device.domainEvents.map((event) => (event as unknown as { move: string }).move);

describe('DeviceEntity', () => {
  const device = () => {
    const fresh = DeviceEntity.register('owner', registration, now);
    fresh.clearEvents();
    return fresh;
  };

  it('says it is there without anybody hearing about it', () => {
    const phone = device();
    phone.checkIn({ protection: 'on', version: '2' }, later);
    expect(phone.getProps()).toMatchObject({ version: '2', lastSeenAt: later });
    expect(moves(phone)).toEqual([]);
  });

  it('is off, quiet or gone until it says otherwise', () => {
    const phone = device();
    phone.checkIn({ protection: 'off', version: '1' }, later);
    expect(phone.state).toBe('off');
    phone.missed(later);
    phone.missed(later);
    expect(phone.state).toBe('quiet');
    phone.checkIn({ protection: 'off', version: '1' }, later);
    expect(phone.state).toBe('off');
    phone.sayGoodbye(later);
    phone.sayGoodbye(later);
    expect(phone.state).toBe('gone');
    phone.missed(later);
    expect(phone.state).toBe('gone');
    phone.registerAgain({ ...registration, name: 'New iPhone' }, later);
    expect(phone.state).toBe('on');
    expect(moves(phone)).toEqual(['off', 'quiet', 'off', 'gone', 'on']);
  });

  it('refuses a blank name', () => {
    expect(() => device().registerAgain({ ...registration, name: ' ' }, now)).toThrow(
      'A device needs a name',
    );
  });
});
