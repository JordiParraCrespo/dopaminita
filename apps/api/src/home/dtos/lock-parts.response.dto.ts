import {
  BLOCK_SERVICES,
  type BlockService,
  DEVICE_KINDS,
  type DeviceKind,
  GUARDIAN_CHARACTERS,
  type GuardianCharacter,
  REQUEST_KINDS,
  REQUEST_SOURCES,
  REQUEST_STATUSES,
  type RequestKind,
  type RequestSource,
  type RequestStatus,
} from '@dopaminita/shared';
import { ApiProperty } from '@nestjs/swagger';

export class BlockDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: BLOCK_SERVICES })
  service!: BlockService;

  @ApiProperty({ type: [String], description: 'Each covers its subdomains' })
  domains!: string[];

  @ApiProperty({ description: 'Whether apps were chosen for it on the iPhone' })
  onPhone!: boolean;

  @ApiProperty({ type: Date, nullable: true, description: 'Open until then; null while locked' })
  openUntil!: Date | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'The request that keeps it open: closing that one locks it again',
  })
  openRequestId!: string | null;
}

export class RequestedBlockDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: BLOCK_SERVICES })
  service!: BlockService;
}

export class AnswerDto {
  @ApiProperty({ format: 'uuid' })
  guardianId!: string;

  @ApiProperty({ enum: ['yes', 'no'] })
  answer!: 'yes' | 'no';

  @ApiProperty({ description: 'What they wrote when they said no; may be empty' })
  message!: string;

  @ApiProperty()
  answeredAt!: Date;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'Until when the PIN they gave is good; null when they have none to read out',
  })
  pinUntil!: Date | null;
}

export class RequestDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: REQUEST_KINDS })
  kind!: RequestKind;

  @ApiProperty({ enum: REQUEST_STATUSES })
  status!: RequestStatus;

  @ApiProperty({ type: [RequestedBlockDto], description: 'Empty for a change of the rules' })
  blocks!: RequestedBlockDto[];

  @ApiProperty()
  minutes!: number;

  @ApiProperty({ description: 'May be empty' })
  reason!: string;

  @ApiProperty({ enum: REQUEST_SOURCES })
  source!: RequestSource;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ type: [AnswerDto], description: 'One per guardian who answered' })
  answers!: AnswerDto[];

  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'When it opens without a PIN; null once somebody said no, or it is over',
  })
  aloneAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'When the guardians may be reminded; null when they may be now',
  })
  nextNudgeAt!: Date | null;

  @ApiProperty({ type: Date, nullable: true })
  openedAt!: Date | null;

  @ApiProperty({ type: String, enum: ['pin', 'wait', null], nullable: true })
  openedBy!: 'pin' | 'wait' | null;

  @ApiProperty({ type: Date, nullable: true, description: 'Open until then; null while it is not' })
  openUntil!: Date | null;
}

export class DeviceDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: DEVICE_KINDS })
  kind!: DeviceKind;

  @ApiProperty()
  name!: string;

  @ApiProperty({
    enum: ['on', 'off', 'quiet', 'gone'],
    description: '`off` cannot block, `quiet` has not been heard of for two days',
  })
  state!: 'on' | 'off' | 'quiet' | 'gone';

  @ApiProperty()
  lastSeenAt!: Date;
}

export class LockStateDto {
  @ApiProperty({ description: 'Whether the guardians hold the keys; nothing is blocked before' })
  isOn!: boolean;

  @ApiProperty({ type: Date, nullable: true })
  lockedAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'Until when the rules may be loosened with the lock on; null when they may not',
  })
  changesUntil!: Date | null;
}

export class GuardianFaceDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: GUARDIAN_CHARACTERS })
  character!: GuardianCharacter;
}
