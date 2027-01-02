import { ApiProblemResponse } from '@dopaminita/backend-core';
import { Controller, Get, Header, UseGuards, Version } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { Seated } from '../../../guardians/decorators/seated-guardian.decorator';
import { GuardianGuard, type SeatedGuardian } from '../../../guardians/guards/guardian.guard';
import { GuardianPageResponseDto } from '../../dtos/guardian-page.response.dto';
import { GetGuardianPageQuery } from './get-guardian-page.query';

@ApiTags('Guardian pages')
@ApiParam({ name: 'guardianId', format: 'uuid' })
@UseGuards(GuardianGuard)
@Controller('guardian/:guardianId')
export class GetGuardianPageHttpController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @NoPolicy('the guardian’s own page')
  // Every open page and app asks again every few seconds, and a home shares an address.
  @Throttle({ default: { limit: 600, ttl: 60_000 } })
  @Version('1')
  @ApiOperation({ summary: 'The lock with everything around it, as a guardian sees it' })
  @ApiResponse({ status: 200, type: GuardianPageResponseDto })
  @ApiProblemResponse({ status: 401, description: 'Not set up here', code: 'GUARDIAN_006' })
  getGuardianPage(@Seated() seated: SeatedGuardian): Promise<GuardianPageResponseDto> {
    return this.queryBus.execute(new GetGuardianPageQuery(seated));
  }
}
