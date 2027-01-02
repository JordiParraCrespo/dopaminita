import { ApiProperty } from '@nestjs/swagger';
import {
  BlockDto,
  DeviceDto,
  GuardianFaceDto,
  LockStateDto,
  RequestDto,
} from './lock-parts.response.dto';

export class GuardianBrowserDto {
  @ApiProperty({ example: 'Safari (iPhone)' })
  label!: string;

  @ApiProperty()
  lastSeenAt!: Date;
}

/** A guardian as their owner sees them. */
export class GuardianDto extends GuardianFaceDto {
  @ApiProperty({ type: Date, nullable: true, description: 'Null while they have not accepted' })
  joinedAt!: Date | null;

  @ApiProperty({ type: Date, nullable: true, description: 'Until when the link that is out works' })
  inviteExpiresAt!: Date | null;

  @ApiProperty({
    type: String,
    enum: ['push', 'email', null],
    nullable: true,
    description: 'How requests reach them',
  })
  reach!: 'push' | 'email' | null;

  @ApiProperty({ type: [GuardianBrowserDto], description: 'Where they are set up' })
  browsers!: GuardianBrowserDto[];
}

/** Everything the owner's screens show, on the web, in Chrome and on the iPhone. */
export class LockResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Whose lock it is: a device keeps to the one it took',
  })
  ownerId!: string;

  @ApiProperty({ description: 'The server’s clock, for countdowns that do not trust the device’s' })
  now!: Date;

  @ApiProperty({ type: LockStateDto })
  lock!: LockStateDto;

  @ApiProperty({ type: [BlockDto] })
  blocks!: BlockDto[];

  @ApiProperty({ type: [GuardianDto] })
  guardians!: GuardianDto[];

  @ApiProperty({ type: RequestDto, nullable: true, description: 'The last one made' })
  request!: RequestDto | null;

  @ApiProperty({ type: [DeviceDto] })
  devices!: DeviceDto[];
}
