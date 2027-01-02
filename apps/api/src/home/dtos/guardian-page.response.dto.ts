import { LOCALES, type Locale } from '@dopaminita/shared';
import { ApiProperty } from '@nestjs/swagger';
import { ActivityDto } from '../../activity/dtos/activity.response.dto';
import {
  BlockDto,
  DeviceDto,
  GuardianFaceDto,
  LockStateDto,
  RequestDto,
} from './lock-parts.response.dto';

/** A guardian as they see themselves. */
export class OwnGuardianDto extends GuardianFaceDto {
  @ApiProperty({ enum: LOCALES })
  locale!: Locale;

  @ApiProperty({ type: String, nullable: true })
  email!: string | null;

  @ApiProperty({ description: 'Whether this browser gets notifications' })
  hasPush!: boolean;
}

/** Everything a guardian's page shows. */
export class GuardianPageResponseDto {
  @ApiProperty({ description: 'The server’s clock, for countdowns that do not trust the device’s' })
  now!: Date;

  @ApiProperty({ type: OwnGuardianDto })
  guardian!: OwnGuardianDto;

  @ApiProperty({ description: 'The first name of whoever they guard' })
  ownerName!: string;

  @ApiProperty({ type: LockStateDto })
  lock!: LockStateDto;

  @ApiProperty({ type: [BlockDto] })
  blocks!: BlockDto[];

  @ApiProperty({ type: RequestDto, nullable: true, description: 'The last one made' })
  request!: RequestDto | null;

  @ApiProperty({ type: [GuardianFaceDto], description: 'Everyone who holds a key, them included' })
  guardians!: GuardianFaceDto[];

  @ApiProperty({ type: [DeviceDto] })
  devices!: DeviceDto[];

  @ApiProperty({ type: [ActivityDto], description: 'The newest first' })
  activity!: ActivityDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The key a browser subscribes to notifications with; null when they are off',
  })
  pushKey!: string | null;

  @ApiProperty({ description: 'The address of the manifest that puts this page on a Home Screen' })
  manifest!: string;
}
