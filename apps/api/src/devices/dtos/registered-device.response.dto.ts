import { ApiProperty } from '@nestjs/swagger';

export class RegisteredDeviceResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({
    description: 'What the page that opens when the app is uninstalled says goodbye with',
  })
  goodbyeToken!: string;
}
