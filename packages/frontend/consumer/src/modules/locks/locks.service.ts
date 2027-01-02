import type { UpdateGuardianInput } from '@dopaminita/shared/schemas/guardian';
import type {
  CheckInDeviceInput,
  RegisterDeviceInput,
  UpdateBlockInput,
} from '@dopaminita/shared/schemas/lock';
import { inject, injectable } from 'inversify';
import { TOKENS } from '../../di/tokens';
import type { ActivityPage } from './activity.entity';
import type { LockEntity } from './lock.entity';
import type { LocksRepository } from './locks.repository';
import type {
  InviteLink,
  NewBlock,
  NewGuardian,
  NewRequest,
  RegisteredDevice,
} from './locks.types';

/** How much of the story one scroll brings. */
export const ACTIVITY_PAGE_SIZE = 40;

@injectable()
export class LocksService {
  constructor(@inject(TOKENS.LocksRepository) private readonly locks: LocksRepository) {}

  get(): Promise<LockEntity> {
    return this.locks.get();
  }

  listActivity(before: string | null = null): Promise<ActivityPage> {
    return this.locks.listActivity(ACTIVITY_PAGE_SIZE, before);
  }

  handOver(): Promise<void> {
    return this.locks.handOver();
  }

  turnOff(): Promise<void> {
    return this.locks.turnOff();
  }

  addBlock(block: NewBlock): Promise<void> {
    return this.locks.addBlock(block);
  }

  updateBlock(blockId: string, change: UpdateBlockInput): Promise<void> {
    return this.locks.updateBlock(blockId, change);
  }

  removeBlock(blockId: string): Promise<void> {
    return this.locks.removeBlock(blockId);
  }

  inviteGuardian(guardian: NewGuardian): Promise<InviteLink> {
    return this.locks.inviteGuardian(guardian);
  }

  renewInvite(guardianId: string): Promise<InviteLink> {
    return this.locks.renewInvite(guardianId);
  }

  updateGuardian(guardianId: string, change: UpdateGuardianInput): Promise<void> {
    return this.locks.updateGuardian(guardianId, change);
  }

  removeGuardian(guardianId: string): Promise<void> {
    return this.locks.removeGuardian(guardianId);
  }

  ask(request: NewRequest): Promise<string> {
    return this.locks.ask(request);
  }

  openWithPin(requestId: string, pin: string): Promise<void> {
    return this.locks.open(requestId, { pin });
  }

  /** A day passed and nobody answered. */
  openAlone(requestId: string): Promise<void> {
    return this.locks.open(requestId, {});
  }

  nudge(requestId: string): Promise<void> {
    return this.locks.nudge(requestId);
  }

  cancel(requestId: string): Promise<void> {
    return this.locks.cancel(requestId);
  }

  close(requestId: string): Promise<void> {
    return this.locks.close(requestId);
  }

  registerDevice(device: RegisterDeviceInput): Promise<RegisteredDevice> {
    return this.locks.registerDevice(device);
  }

  checkIn(deviceId: string, state: CheckInDeviceInput): Promise<void> {
    return this.locks.checkIn(deviceId, state);
  }

  removeDevice(deviceId: string): Promise<void> {
    return this.locks.removeDevice(deviceId);
  }

  sayGoodbye(token: string): Promise<void> {
    return this.locks.sayGoodbye(token);
  }
}
