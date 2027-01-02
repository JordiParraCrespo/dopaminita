import type {
  ChangeOwnPasswordDto,
  DeleteAccountDto,
  UpdateProfileDto,
} from '@dopaminita/shared/schemas/profile';
import { inject, injectable } from 'inversify';
import { TOKENS } from '../../di/tokens';
import type { ProfileEntity, UserSessionEntity } from './profile.entity';
import type { ProfileRepository } from './profile.repository';

@injectable()
export class ProfileService {
  constructor(
    @inject(TOKENS.ProfileRepository)
    private readonly profileRepository: ProfileRepository,
  ) {}

  async get(): Promise<ProfileEntity> {
    return this.profileRepository.get();
  }

  async update(dto: UpdateProfileDto): Promise<ProfileEntity> {
    return this.profileRepository.update(dto);
  }

  async changePassword(dto: ChangeOwnPasswordDto): Promise<void> {
    return this.profileRepository.changePassword(dto);
  }

  async deleteAccount(dto: DeleteAccountDto): Promise<void> {
    return this.profileRepository.deleteAccount(dto);
  }

  async getSessions(): Promise<UserSessionEntity[]> {
    return this.profileRepository.getSessions();
  }

  async revokeSession(sessionId: string): Promise<void> {
    return this.profileRepository.revokeSession(sessionId);
  }

  async revokeOtherSessions(): Promise<void> {
    return this.profileRepository.revokeOtherSessions();
  }
}
