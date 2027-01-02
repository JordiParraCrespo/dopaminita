import { heyApiSdk } from '@dopaminita/api-client';
import { AppError } from '@dopaminita/frontend-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LocksRepository } from '../locks.repository';
import { lockDto } from './lock.fixtures';

vi.mock('@dopaminita/api-client', () => ({
  heyApiSdk: {
    getLock: vi.fn(),
    listActivity: vi.fn(),
    inviteGuardian: vi.fn(),
    openRequest: vi.fn(),
  },
}));

const api = vi.mocked(heyApiSdk);

describe('LocksRepository', () => {
  const locks = new LocksRepository();

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('reads the lock into entities with dates', async () => {
    api.getLock.mockResolvedValue({ data: lockDto() } as never);

    const lock = await locks.get();

    expect(lock.guardians[0].joinedAt).toBeInstanceOf(Date);
    expect(lock.devices[0].lastSeenAt).toEqual(new Date(lockDto().devices[0].lastSeenAt));
    expect(lock.request).toBeNull();
  });

  it('asks for the first page without a `before`, and for the next with one', async () => {
    api.listActivity.mockResolvedValue({ data: { items: [], before: null } } as never);

    await locks.listActivity(40, null);
    await locks.listActivity(40, 'line-1');

    const [[first], [next]] = api.listActivity.mock.calls;
    expect(first?.query).toEqual({ limit: 40 });
    expect(next?.query).toEqual({ limit: 40, before: 'line-1' });
  });

  it('keeps what the server said about a refusal, the guesses left included', async () => {
    const problem = { title: 'Wrong PIN', status: 422, code: 'REQUEST_004', attemptsLeft: 3 };
    api.openRequest.mockRejectedValue(problem);

    const failure = await locks.open('request', { pin: '0000' }).catch((error) => error);

    expect(failure).toBeInstanceOf(AppError);
    expect(failure).toMatchObject({ code: 'REQUEST_004', status: 422 });
    expect(failure.problem.attemptsLeft).toBe(3);
  });

  it('has no status when the server could not be reached', async () => {
    api.getLock.mockRejectedValue(new TypeError('Failed to fetch'));

    const failure = await locks.get().catch((error) => error);

    expect(failure).toBeInstanceOf(AppError);
    expect(failure.status).toBeUndefined();
  });
});
