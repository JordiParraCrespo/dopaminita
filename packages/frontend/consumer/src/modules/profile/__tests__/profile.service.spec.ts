import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProfileRepository } from '../profile.repository';
import { ProfileService } from '../profile.service';

describe('ProfileService', () => {
  let repository: Record<string, ReturnType<typeof vi.fn>>;
  let service: ProfileService;

  beforeEach(() => {
    repository = {
      get: vi.fn().mockResolvedValue({ id: 'user-1' }),
      update: vi.fn().mockResolvedValue({ id: 'user-1' }),
      changePassword: vi.fn().mockResolvedValue(undefined),
      getSessions: vi.fn().mockResolvedValue([]),
      revokeSession: vi.fn().mockResolvedValue(undefined),
      revokeOtherSessions: vi.fn().mockResolvedValue(undefined),
    };
    service = new ProfileService(repository as unknown as ProfileRepository);
  });

  it('passes a profile update straight through', async () => {
    await service.update({ firstName: 'Adri', phone: null });

    expect(repository.update).toHaveBeenCalledWith({
      firstName: 'Adri',
      phone: null,
    });
  });

  it('forwards session operations', async () => {
    await service.revokeSession('session-2');
    await service.revokeOtherSessions();

    expect(repository.revokeSession).toHaveBeenCalledWith('session-2');
    expect(repository.revokeOtherSessions).toHaveBeenCalled();
  });
});
