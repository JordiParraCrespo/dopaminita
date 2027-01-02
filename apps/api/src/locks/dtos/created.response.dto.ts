import { ApiProperty } from '@nestjs/swagger';

/** What a write answers: the id to find the new thing by in `GET /v1/lock`. */
export class CreatedResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}
