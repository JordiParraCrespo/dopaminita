import type { StageJobParams } from '@dopaminita/backend-ddd';
import { I18nService } from '@dopaminita/backend-i18n';
import { QUEUE_NAMES } from '@dopaminita/shared';
import { Inject, Injectable } from '@nestjs/common';
import type { GuardianRepositoryPort } from '../../guardians/database/guardian.repository.port';
import type { GuardianDeviceRepositoryPort } from '../../guardians/database/guardian-device.repository.port';
import {
  GUARDIAN_DEVICE_REPOSITORY,
  GUARDIAN_REPOSITORY,
} from '../../guardians/guardians.di-tokens';
import type { UserRepositoryPort } from '../../users/database/user.repository.port';
import { USER_REPOSITORY } from '../../users/user.di-tokens';
import type { FarewellPort } from '../application/farewell.port';
import { farewellStory, tell } from '../application/story.factory';
import { NOTE_JOB, type NoteJob } from './note-queue.adapter';

@Injectable()
export class FarewellAdapter implements FarewellPort {
  constructor(
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(GUARDIAN_DEVICE_REPOSITORY) private readonly devices: GuardianDeviceRepositoryPort,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    private readonly i18n: I18nService,
  ) {}

  async prepare(ownerId: string): Promise<StageJobParams[]> {
    const owner = (await this.users.findOneById(ownerId)).map((user) => user.firstName);
    const active = (await this.guardians.findByOwner(ownerId)).filter(({ isActive }) => isActive);
    const story = farewellStory(ownerId);

    return Promise.all(
      active.map(async ({ id, locale, email }) => {
        const words = tell(story, owner.unwrapOr(''), this.i18n.for(locale));
        const payload: NoteJob = {
          guardianId: id,
          // It opens nothing: their page goes with the account.
          note: { ...words, tag: story.tag },
          reader: { locale, email, targets: await this.devices.findPushTargets(id) },
        };
        return {
          queue: QUEUE_NAMES.NOTES,
          jobName: NOTE_JOB,
          payload,
          reason: 'The account was deleted; owed to each of its guardians',
        };
      }),
    );
  }
}
