import { heyApiSdk as api } from '@dopaminita/api-client';
import { MapApiError } from '@dopaminita/frontend-core';
import type { UpdateGuardianInput } from '@dopaminita/shared/schemas/guardian';
import type {
  CheckInDeviceInput,
  OpenRequestInput,
  RegisterDeviceInput,
  UpdateBlockInput,
} from '@dopaminita/shared/schemas/lock';
import { injectable } from 'inversify';
import type { ActivityPage } from './activity.entity';
import type { LockEntity } from './lock.entity';
import { toActivity, toLock } from './lock.mapper';
import { LocksErrors } from './locks.errors';
import type {
  InviteLink,
  NewBlock,
  NewGuardian,
  NewRequest,
  RegisteredDevice,
} from './locks.types';

const throwOnError = true;

@injectable()
export class LocksRepository {
  @MapApiError(LocksErrors.FETCH_FAILED)
  async get(): Promise<LockEntity> {
    const { data } = await api.getLock({ throwOnError });
    return toLock(data, Date.now());
  }

  @MapApiError(LocksErrors.ACTIVITY_FAILED)
  async listActivity(limit: number, before: string | null): Promise<ActivityPage> {
    const query = { limit, ...(before !== null && { before }) };
    const { data } = await api.listActivity({ query, throwOnError });
    return { items: data.items.map(toActivity), before: data.before };
  }

  @MapApiError(LocksErrors.CHANGE_FAILED)
  async handOver(): Promise<void> {
    await api.handOverKeys({ throwOnError });
  }

  @MapApiError(LocksErrors.CHANGE_FAILED)
  async turnOff(): Promise<void> {
    await api.turnOffLock({ throwOnError });
  }

  @MapApiError(LocksErrors.CHANGE_FAILED)
  async addBlock(body: NewBlock): Promise<void> {
    await api.createBlock({ body, throwOnError });
  }

  @MapApiError(LocksErrors.CHANGE_FAILED)
  async updateBlock(blockId: string, body: UpdateBlockInput): Promise<void> {
    await api.updateBlock({ path: { id: blockId }, body, throwOnError });
  }

  @MapApiError(LocksErrors.CHANGE_FAILED)
  async removeBlock(blockId: string): Promise<void> {
    await api.deleteBlock({ path: { id: blockId }, throwOnError });
  }

  @MapApiError(LocksErrors.CHANGE_FAILED)
  async inviteGuardian(body: NewGuardian): Promise<InviteLink> {
    const { data } = await api.inviteGuardian({ body, throwOnError });
    return { guardianId: data.id, url: data.url, expiresAt: new Date(data.expiresAt) };
  }

  @MapApiError(LocksErrors.CHANGE_FAILED)
  async renewInvite(guardianId: string): Promise<InviteLink> {
    const { data } = await api.renewInvite({ path: { id: guardianId }, throwOnError });
    return { guardianId: data.id, url: data.url, expiresAt: new Date(data.expiresAt) };
  }

  @MapApiError(LocksErrors.CHANGE_FAILED)
  async updateGuardian(guardianId: string, body: UpdateGuardianInput): Promise<void> {
    await api.updateGuardian({ path: { id: guardianId }, body, throwOnError });
  }

  @MapApiError(LocksErrors.CHANGE_FAILED)
  async removeGuardian(guardianId: string): Promise<void> {
    await api.removeGuardian({ path: { id: guardianId }, throwOnError });
  }

  @MapApiError(LocksErrors.REQUEST_FAILED)
  async ask(body: NewRequest): Promise<string> {
    const { data } = await api.createRequest({ body, throwOnError });
    return data.id;
  }

  @MapApiError(LocksErrors.REQUEST_FAILED)
  async open(requestId: string, body: OpenRequestInput): Promise<void> {
    await api.openRequest({ path: { id: requestId }, body, throwOnError });
  }

  @MapApiError(LocksErrors.REQUEST_FAILED)
  async nudge(requestId: string): Promise<void> {
    await api.nudgeRequest({ path: { id: requestId }, throwOnError });
  }

  @MapApiError(LocksErrors.REQUEST_FAILED)
  async cancel(requestId: string): Promise<void> {
    await api.cancelRequest({ path: { id: requestId }, throwOnError });
  }

  @MapApiError(LocksErrors.REQUEST_FAILED)
  async close(requestId: string): Promise<void> {
    await api.closeRequest({ path: { id: requestId }, throwOnError });
  }

  @MapApiError(LocksErrors.DEVICE_FAILED)
  async registerDevice(body: RegisterDeviceInput): Promise<RegisteredDevice> {
    const { data } = await api.registerDevice({ body, throwOnError });
    return data;
  }

  @MapApiError(LocksErrors.DEVICE_FAILED)
  async checkIn(deviceId: string, body: CheckInDeviceInput): Promise<void> {
    await api.checkInDevice({ path: { id: deviceId }, body, throwOnError });
  }

  @MapApiError(LocksErrors.DEVICE_FAILED)
  async removeDevice(deviceId: string): Promise<void> {
    await api.removeDevice({ path: { id: deviceId }, throwOnError });
  }

  @MapApiError(LocksErrors.DEVICE_FAILED)
  async sayGoodbye(token: string): Promise<void> {
    await api.sayGoodbye({ body: { token }, throwOnError });
  }
}
