import {
  ACTIVITY_TYPES,
  type ActivityType,
  GUARDIAN_CHARACTERS,
  type GuardianCharacter,
  REQUEST_KINDS,
  type RequestKind,
} from '@dopaminita/shared';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Activity } from '../domain/activity.types';

/** Which of these a line has depends on its type. */
export class ActivityDataDto {
  @ApiPropertyOptional({ format: 'uuid' })
  requestId?: string;

  @ApiPropertyOptional({ enum: REQUEST_KINDS })
  kind?: RequestKind;

  @ApiPropertyOptional({ type: [String] })
  blocks?: readonly string[];

  @ApiPropertyOptional()
  minutes?: number;

  @ApiPropertyOptional({ description: 'What the person wrote when they asked' })
  reason?: string;

  @ApiPropertyOptional({ description: 'The name of the guardian it is about' })
  guardian?: string;

  @ApiPropertyOptional({ enum: GUARDIAN_CHARACTERS, description: 'The plush they were then' })
  character?: GuardianCharacter;

  @ApiPropertyOptional({ description: 'What the guardian wrote when they said no' })
  message?: string;

  @ApiPropertyOptional({ description: 'The name of the device it is about' })
  device?: string;
}

export class ActivityDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ACTIVITY_TYPES })
  type!: ActivityType;

  @ApiProperty({ type: ActivityDataDto })
  data!: ActivityDataDto;

  @ApiProperty()
  createdAt!: Date;
}

export function toActivityDto({ id, type, data, createdAt }: Activity): ActivityDto {
  return { id, type, data, createdAt };
}

export class ActivityPageDto {
  @ApiProperty({ type: [ActivityDto], description: 'Newest first' })
  items!: ActivityDto[];

  @ApiProperty({ type: String, nullable: true, description: 'Send it back as `before` for more' })
  before!: string | null;
}
