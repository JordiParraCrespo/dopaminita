import { GUARDIAN_CHARACTERS, type GuardianCharacter } from '@dopaminita/shared';
import { ApiProperty } from '@nestjs/swagger';

/** A new link to send to a guardian. This answer is the only place it is ever shown. */
export class InviteLinkResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ description: 'The link to send. It works once.' })
  url!: string;

  @ApiProperty()
  expiresAt!: Date;
}

/** What someone who opens an invitation sees before they accept. */
export class InvitePreviewResponseDto {
  @ApiProperty({ description: 'The first name of whoever asks' })
  ownerName!: string;

  @ApiProperty({ description: 'What the owner calls the guardian' })
  name!: string;

  @ApiProperty({ enum: GUARDIAN_CHARACTERS })
  character!: GuardianCharacter;

  @ApiProperty()
  expiresAt!: Date;
}

export class AcceptedInviteResponseDto {
  @ApiProperty({ format: 'uuid', description: 'The guardian this browser is set up as' })
  guardianId!: string;
}
