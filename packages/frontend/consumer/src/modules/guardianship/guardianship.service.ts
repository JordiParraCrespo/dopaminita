import type { GuardianLocale } from '@dopaminita/shared/constants/lock';
import type {
  PushSubscriptionInput,
  UpdateGuardianSelfInput,
} from '@dopaminita/shared/schemas/guardian';
import { inject, injectable } from 'inversify';
import { TOKENS } from '../../di/tokens';
import type {
  GivenPin,
  GuardianshipEntity,
  HomeScreenManifest,
  InvitePreview,
} from './guardianship.entity';
import type { GuardianshipRepository } from './guardianship.repository';

/** What a guardian does, none of which needs an account: their cookie says who they are. */
@injectable()
export class GuardianshipService {
  constructor(
    @inject(TOKENS.GuardianshipRepository) private readonly pages: GuardianshipRepository,
  ) {}

  previewInvite(token: string): Promise<InvitePreview> {
    return this.pages.previewInvite(token);
  }

  /** Answers the id of the guardian this browser is from now on. */
  acceptInvite(token: string, locale: GuardianLocale): Promise<string> {
    return this.pages.acceptInvite(token, locale);
  }

  emailNewLink(guardianId: string): Promise<void> {
    return this.pages.emailNewLink(guardianId);
  }

  handOff(guardianId: string, code: string): Promise<void> {
    return this.pages.handOff(guardianId, code);
  }

  get(guardianId: string): Promise<GuardianshipEntity> {
    return this.pages.get(guardianId);
  }

  manifest(guardianId: string): Promise<HomeScreenManifest> {
    return this.pages.manifest(guardianId);
  }

  approve(guardianId: string, requestId: string): Promise<GivenPin> {
    return this.pages.approve(guardianId, requestId);
  }

  decline(guardianId: string, requestId: string, message: string): Promise<void> {
    return this.pages.decline(guardianId, requestId, message);
  }

  update(guardianId: string, change: UpdateGuardianSelfInput): Promise<void> {
    return this.pages.update(guardianId, change);
  }

  resign(guardianId: string): Promise<void> {
    return this.pages.resign(guardianId);
  }

  savePush(guardianId: string, subscription: PushSubscriptionInput): Promise<void> {
    return this.pages.savePush(guardianId, subscription);
  }

  forgetPush(guardianId: string): Promise<void> {
    return this.pages.forgetPush(guardianId);
  }
}
