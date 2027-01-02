import { ApiProperty } from '@nestjs/swagger';

export class FarewellResponseDto {
  @ApiProperty({
    type: Date,
    nullable: true,
    description:
      'When the account was deleted; null while it is there, and for one that never existed. Only a date opens anything.',
  })
  leftAt!: Date | null;
}
