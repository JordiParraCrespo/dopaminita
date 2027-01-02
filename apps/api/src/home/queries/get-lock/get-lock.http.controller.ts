import { ApiAuthProblemResponses } from '@dopaminita/backend-core';
import { Controller, Get, Header, UseGuards, Version } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { NoPolicy } from '../../../auth/decorators/check-policies.decorator';
import { CurrentUser } from '../../../auth/decorators/current-user.decorator';
import { ApiAuthGuard } from '../../../auth/guards/api-auth.guard';
import { LockResponseDto } from '../../dtos/lock.response.dto';
import { GetLockQuery } from './get-lock.query';

@ApiTags('Lock')
@ApiBearerAuth()
@ApiAuthProblemResponses()
@UseGuards(ApiAuthGuard)
@Controller('lock')
export class GetLockHttpController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  @NoPolicy('the caller’s own lock')
  // Every open page and app asks again every few seconds, and a home shares an address.
  @Throttle({ default: { limit: 600, ttl: 60_000 } })
  @Version('1')
  @ApiOperation({ summary: 'The lock with everything around it, as the owner sees it' })
  @ApiResponse({ status: 200, type: LockResponseDto })
  getLock(@CurrentUser('id') ownerId: string): Promise<LockResponseDto> {
    return this.queryBus.execute(new GetLockQuery(ownerId));
  }
}
