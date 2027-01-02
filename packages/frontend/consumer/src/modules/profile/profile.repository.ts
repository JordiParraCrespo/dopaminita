import {
  heyApiSdk as api,
  ProfileApi,
  type ProfileResponseDto,
  type UserSessionResponseDto,
} from '@dopaminita/api-client';
import { AppError, MapApiError } from '@dopaminita/frontend-core';
import type {
  ChangeOwnPasswordDto,
  DeleteAccountDto,
  UpdateProfileDto,
} from '@dopaminita/shared/schemas/profile';
import { injectable } from 'inversify';
import { ProfileEntity, UserSessionEntity } from './profile.entity';
import { ProfileErrors } from './profile.errors';

function toProfile(data: ProfileResponseDto): ProfileEntity {
  return new ProfileEntity(
    data.id,
    data.email,
    data.firstName,
    data.lastName,
    data.phone,
    data.jobTitle,
    data.role,
    data.emailVerified,
    data.twoFactorEnabled,
    data.hasPassword,
    new Date(data.createdAt),
    new Date(data.updatedAt),
  );
}

function toSession(data: UserSessionResponseDto): UserSessionEntity {
  return new UserSessionEntity(
    data.id,
    data.ipAddress,
    data.userAgent,
    data.current,
    new Date(data.createdAt),
    // The API's `updatedAt` on a session is when it was last seen; the entity
    // says so, rather than making every screen remember the translation.
    new Date(data.updatedAt),
    new Date(data.expiresAt),
  );
}

@injectable()
export class ProfileRepository {
  @MapApiError(ProfileErrors.FETCH_FAILED)
  async get(): Promise<ProfileEntity> {
    const data = await ProfileApi.getProfile();
    if (!data) throw new AppError(ProfileErrors.FETCH_FAILED);
    return toProfile(data);
  }

  @MapApiError(ProfileErrors.UPDATE_FAILED)
  async update(dto: UpdateProfileDto): Promise<ProfileEntity> {
    const data = await ProfileApi.updateProfile(dto);
    if (!data) throw new AppError(ProfileErrors.UPDATE_FAILED);
    return toProfile(data);
  }

  @MapApiError(ProfileErrors.CHANGE_PASSWORD_FAILED)
  async changePassword(dto: ChangeOwnPasswordDto): Promise<void> {
    await ProfileApi.changePassword(dto);
  }

  @MapApiError(ProfileErrors.DELETE_ACCOUNT_FAILED)
  async deleteAccount(dto: DeleteAccountDto): Promise<void> {
    await api.deleteAccount({ body: dto, throwOnError: true });
  }

  @MapApiError(ProfileErrors.FETCH_SESSIONS_FAILED)
  async getSessions(): Promise<UserSessionEntity[]> {
    const data = await ProfileApi.findSessions();
    return (data ?? []).map(toSession);
  }

  @MapApiError(ProfileErrors.REVOKE_SESSION_FAILED)
  async revokeSession(sessionId: string): Promise<void> {
    await ProfileApi.revokeSession(sessionId);
  }

  @MapApiError(ProfileErrors.REVOKE_SESSION_FAILED)
  async revokeOtherSessions(): Promise<void> {
    await ProfileApi.revokeOtherSessions();
  }
}
