import { ApiProperty } from '@nestjs/swagger';

/** The one time a PIN leaves the server. */
export class GivenPinResponseDto {
  @ApiProperty({ example: '4821' })
  pin!: string;

  @ApiProperty()
  expiresAt!: Date;
}
