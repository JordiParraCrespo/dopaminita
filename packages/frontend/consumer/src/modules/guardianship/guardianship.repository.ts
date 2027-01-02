import { heyApiSdk as api, type GuardianPageResponseDto } from '@dopaminita/api-client';
import { MapApiError } from '@dopaminita/frontend-core';
import type { GuardianLocale } from '@dopaminita/shared/constants/lock';
import type {
  PushSubscriptionInput,
  UpdateGuardianSelfInput,
} from '@dopaminita/shared/schemas/guardian';
import { injectable } from 'inversify';
import { toActivity, toBlock, toClockLag, toDevice, toRequest } from '../locks/lock.mapper';
import {
  type GivenPin,
  GuardianshipEntity,
  type HomeScreenManifest,
  type InvitePreview,
} from './guardianship.entity';
import { GuardianshipErrors } from './guardianship.errors';

const throwOnError = true;
const dateOrNull = (value: string | null): Date | null => (value === null ? null : new Date(value));

function toGuardianship(data: GuardianPageResponseDto): GuardianshipEntity {
  return new GuardianshipEntity(
    data.guardian,
    data.ownerName,
    data.lock.isOn,
    dateOrNull(data.lock.lockedAt),
    dateOrNull(data.lock.changesUntil),
    data.blocks.map(toBlock),
    data.request && toRequest(data.request),
    data.guardians,
    data.devices.map(toDevice),
    data.activity.map(toActivity),
    data.pushKey,
    toClockLag(data.now, Date.now()),
  );
}

@injectable()
export class GuardianshipRepository {
  @MapApiError(GuardianshipErrors.INVITE_FAILED)
  async previewInvite(token: string): Promise<InvitePreview> {
    const { data } = await api.previewInvite({ body: { token }, throwOnError });
    return { ...data, expiresAt: new Date(data.expiresAt) };
  }

  @MapApiError(GuardianshipErrors.INVITE_FAILED)
  async acceptInvite(token: string, locale: GuardianLocale): Promise<string> {
    const { data } = await api.acceptInvite({ body: { token, locale }, throwOnError });
    return data.guardianId;
  }

  @MapApiError(GuardianshipErrors.INVITE_FAILED)
  async emailNewLink(guardianId: string): Promise<void> {
    await api.emailNewLink({ body: { guardianId }, throwOnError });
  }

  @MapApiError(GuardianshipErrors.INVITE_FAILED)
  async handOff(guardianId: string, code: string): Promise<void> {
    await api.handOffSession({ path: { guardianId }, body: { code }, throwOnError });
  }

  @MapApiError(GuardianshipErrors.FETCH_FAILED)
  async get(guardianId: string): Promise<GuardianshipEntity> {
    const { data } = await api.getGuardianPage({ path: { guardianId }, throwOnError });
    return toGuardianship(data);
  }

  @MapApiError(GuardianshipErrors.FETCH_FAILED)
  async manifest(guardianId: string): Promise<HomeScreenManifest> {
    const { data } = await api.getManifest({ path: { guardianId }, throwOnError });
    return data;
  }

  @MapApiError(GuardianshipErrors.ANSWER_FAILED)
  async approve(guardianId: string, requestId: string): Promise<GivenPin> {
    const { data } = await api.approveRequest({ path: { guardianId, requestId }, throwOnError });
    return { pin: data.pin, expiresAt: new Date(data.expiresAt) };
  }

  @MapApiError(GuardianshipErrors.ANSWER_FAILED)
  async decline(guardianId: string, requestId: string, message: string): Promise<void> {
    await api.declineRequest({
      path: { guardianId, requestId },
      body: { message },
      throwOnError,
    });
  }

  @MapApiError(GuardianshipErrors.CHANGE_FAILED)
  async update(guardianId: string, body: UpdateGuardianSelfInput): Promise<void> {
    await api.updateOwnGuardian({ path: { guardianId }, body, throwOnError });
  }

  @MapApiError(GuardianshipErrors.CHANGE_FAILED)
  async resign(guardianId: string): Promise<void> {
    await api.resignGuardian({ path: { guardianId }, throwOnError });
  }

  @MapApiError(GuardianshipErrors.CHANGE_FAILED)
  async savePush(guardianId: string, body: PushSubscriptionInput): Promise<void> {
    await api.savePush({ path: { guardianId }, body, throwOnError });
  }

  @MapApiError(GuardianshipErrors.CHANGE_FAILED)
  async forgetPush(guardianId: string): Promise<void> {
    await api.forgetPush({ path: { guardianId }, throwOnError });
  }
}
