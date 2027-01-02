import { Controller, Get, Param, ParseUUIDPipe, Version } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { FarewellResponseDto } from '../../dtos/farewell.response.dto';
import { GetFarewellQuery } from './get-farewell.query';

@ApiTags('Devices')
@Controller('farewells')
export class GetFarewellHttpController {
  constructor(private readonly queryBus: QueryBus) {}

  // Asks for no session: nobody can be signed in to an account that is gone.
  @Get(':ownerId')
  @NoPolicy('tells whoever knows the id of an account only whether it was deleted')
  @Version('1')
  @ApiOperation({
    summary: 'Whether an account was deleted',
    description:
      'For a device that nobody is signed in on. It keeps everything asleep until it knows that the account is gone, and with it the guardians who could open it.',
  })
  @ApiResponse({ status: 200, type: FarewellResponseDto })
  getFarewell(@Param('ownerId', ParseUUIDPipe) ownerId: string): Promise<FarewellResponseDto> {
    return this.queryBus.execute(new GetFarewellQuery(ownerId));
  }
}
