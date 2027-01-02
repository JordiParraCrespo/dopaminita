import type { PushSubscriptionInput } from '@dopaminita/shared';
import type { GuardianDevice, PushTarget } from '../domain/guardian-device.types';
import type { NewSeat } from './guardian.repository.port';

/** The browsers set up as guardians. */
export interface GuardianDeviceRepositoryPort {
  seat(guardianId: string, seat: NewSeat): Promise<void>;
  /** The browser holding that cookie, if it is this guardian's. Notes that it was here. */
  visit(guardianId: string, tokenHash: string, now: Date): Promise<GuardianDevice | null>;
  /** Those that arrived, the last one here first. */
  findByGuardians(guardianIds: readonly string[]): Promise<GuardianDevice[]>;
  savePush(deviceId: string, guardianId: string, push: PushSubscriptionInput): Promise<void>;
  forgetPush(deviceId: string): Promise<void>;
  /** Where to send a guardian's notifications: one per browser that allowed them. */
  findPushTargets(guardianId: string): Promise<PushTarget[]>;
}
