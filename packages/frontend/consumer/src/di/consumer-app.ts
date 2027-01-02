import type { DopaminitaApp } from '@dopaminita/frontend-core';
import type { GuardianshipService } from '../modules/guardianship';
import { GuardianshipModule } from '../modules/guardianship';
import type { LocksService } from '../modules/locks';
import { LocksModule } from '../modules/locks';
import type { ProfileService } from '../modules/profile';
import { ProfileModule } from '../modules/profile';
import { TOKENS } from './tokens';

/**
 * What a consumer app loads into `DopaminitaApp.create({ modules })`. Loading these
 * is what makes an app the consumer product; the admin product loads
 * `adminModules` instead, and no app loads both.
 */
export const consumerModules = [GuardianshipModule, LocksModule, ProfileModule];

/**
 * The consumer product's services, resolved from the kernel container.
 *
 * `DopaminitaApp` only knows the kernel; the product's services are reached
 * through the container, and this wrapper is the one place that does so, so
 * the query hooks read `app.locks` like they read `app.auth`.
 */
export class ConsumerApp {
  private static readonly instances = new WeakMap<DopaminitaApp, ConsumerApp>();

  private constructor(public readonly kernel: DopaminitaApp) {}

  static for(app: DopaminitaApp): ConsumerApp {
    let instance = ConsumerApp.instances.get(app);
    if (!instance) {
      instance = new ConsumerApp(app);
      ConsumerApp.instances.set(app, instance);
    }
    return instance;
  }

  get auth() {
    return this.kernel.auth;
  }

  get users() {
    return this.kernel.users;
  }

  get guardianship(): GuardianshipService {
    return this.kernel.container.get(TOKENS.GuardianshipService);
  }

  get locks(): LocksService {
    return this.kernel.container.get(TOKENS.LocksService);
  }

  get profile(): ProfileService {
    return this.kernel.container.get(TOKENS.ProfileService);
  }
}
