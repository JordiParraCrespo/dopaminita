import { AppError } from '@dopaminita/backend-core';
import { None, Some } from 'oxide.ts';
import { describe, expect, it, vi } from 'vitest';
import type { FarewellPort } from '../../../../notifications/application/farewell.port';
import { ProfileErrors } from '../../../../profile/domain/profile.errors';
import type { ProfileAuthPort } from '../../../../profile/infrastructure/profile-auth.port';
import type { UserRepositoryPort } from '../../../../users/database/user.repository.port';
import { DeleteAccountCommand } from '../delete-account.command';
import { DeleteAccountCommandHandler } from '../delete-account.command-handler';

const headers = { cookie: 'session=abc' };

function setup(account: { hasPassword?: boolean } | null = {}) {
  const order: string[] = [];
  const step = (name: string) => vi.fn(async () => void order.push(name));
  const user = account && {
    hasPassword: true,
    delete: vi.fn(),
    ...account,
  };
  const users = {
    findOneById: vi.fn().mockResolvedValue(user ? Some(user) : None),
    delete: step('deleted'),
  };
  const profileAuth = { confirmPassword: step('confirmed') };
  const tell = step('guardians told');
  const farewell = {
    prepare: vi.fn(async () => {
      order.push('guardians read');
      return tell;
    }),
  };
  const handler = new DeleteAccountCommandHandler(
    users as unknown as UserRepositoryPort,
    profileAuth as unknown as ProfileAuthPort,
    farewell as unknown as FarewellPort,
  );
  const run = (password?: string) =>
    handler.execute(new DeleteAccountCommand({ headers, userId: 'me', password }));
  return { run, order, user, users, profileAuth, farewell };
}

describe('DeleteAccountCommandHandler', () => {
  it('reads the guardians before they go with the account, and tells them after', async () => {
    const { run, order, user, users, profileAuth, farewell } = setup();
    await run('secret');
    expect(order).toEqual(['confirmed', 'guardians read', 'deleted', 'guardians told']);
    expect(profileAuth.confirmPassword).toHaveBeenCalledWith(headers, 'secret');
    expect(farewell.prepare).toHaveBeenCalledWith('me');
    expect(user?.delete).toHaveBeenCalledTimes(1);
    expect(users.delete).toHaveBeenCalledWith(user);
  });

  it('deletes nothing and tells nobody without the right password', async () => {
    const missing = setup();
    await expect(missing.run()).rejects.toMatchObject({ code: 'PROFILE_002' });
    expect(missing.order).toEqual([]);

    const wrong = setup();
    wrong.profileAuth.confirmPassword.mockRejectedValue(
      new AppError(ProfileErrors.INCORRECT_PASSWORD),
    );
    await expect(wrong.run('guess')).rejects.toMatchObject({ code: 'PROFILE_002' });
    expect(wrong.order).toEqual([]);
  });

  it('asks an account that signs in with Google alone for no password', async () => {
    const { run, order, profileAuth } = setup({ hasPassword: false });
    await run();
    expect(profileAuth.confirmPassword).not.toHaveBeenCalled();
    expect(order).toContain('deleted');
  });

  it('tells nobody when the account could not be deleted', async () => {
    const { run, order, users } = setup();
    users.delete.mockRejectedValue(new Error('The database is down'));
    await expect(run('secret')).rejects.toThrow('The database is down');
    expect(order).toEqual(['confirmed', 'guardians read']);
  });

  it('answers that there is no such profile when it is already gone', async () => {
    await expect(setup(null).run('secret')).rejects.toMatchObject({ code: 'PROFILE_001' });
  });
});
